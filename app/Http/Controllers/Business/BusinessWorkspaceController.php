<?php

namespace App\Http\Controllers\Business;

use App\Http\Controllers\Controller;
use App\Models\BusinessCustomer;
use App\Models\EventCreditAllocation;
use App\Models\User;
use App\Models\UserCoupon;
use App\Models\Wedding;
use App\Services\Billing\BillingService;
use App\Services\Billing\PlanCatalog;
use App\Services\Billing\RazorpayService;
use App\Services\Business\BusinessAccountService;
use App\Services\Business\BusinessCreditService;
use App\Services\Business\BusinessEntitlementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BusinessWorkspaceController extends Controller
{
    public function customers(Request $request): Response
    {
        $user = $this->businessUser($request);
        $q = trim((string) $request->query('q', ''));

        $customers = BusinessCustomer::query()
            ->where('user_id', $user->id)
            ->when($q !== '', function ($query) use ($q): void {
                $query->where(function ($inner) use ($q): void {
                    $inner->where('name', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%")
                        ->orWhere('phone', 'like', "%{$q}%");
                });
            })
            ->withCount('events')
            ->latest('id')
            ->get()
            ->map(fn (BusinessCustomer $customer): array => [
                'id' => $customer->id,
                'name' => $customer->name,
                'email' => $customer->email,
                'phone' => $customer->phone,
                'notes' => $customer->notes,
                'archived' => $customer->isArchived(),
                'events_count' => (int) $customer->events_count,
            ]);

        return Inertia::render('business/customers', [
            'customers' => $customers,
            'filters' => ['q' => $q],
            'create_event' => $request->boolean('create_event'),
        ]);
    }

    public function storeCustomer(Request $request): RedirectResponse
    {
        $user = $this->businessUser($request);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $customer = BusinessCustomer::query()->create([
            'user_id' => $user->id,
            ...$data,
        ]);

        if ($request->boolean('create_event')) {
            return redirect()->to('/events?create=1&business_customer_id='.$customer->id);
        }

        return back()->with('toast', ['type' => 'success', 'message' => 'Customer saved.']);
    }

    public function updateCustomer(Request $request, BusinessCustomer $customer): RedirectResponse
    {
        $user = $this->businessUser($request);
        abort_unless((int) $customer->user_id === (int) $user->id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $customer->fill($data)->save();

        return back()->with('toast', ['type' => 'success', 'message' => 'Customer updated.']);
    }

    public function archiveCustomer(Request $request, BusinessCustomer $customer): RedirectResponse
    {
        $user = $this->businessUser($request);
        abort_unless((int) $customer->user_id === (int) $user->id, 403);
        $customer->forceFill(['archived_at' => now()])->save();

        return back()->with('toast', ['type' => 'success', 'message' => 'Customer archived.']);
    }

    public function destroyCustomer(Request $request, BusinessCustomer $customer): RedirectResponse
    {
        $user = $this->businessUser($request);
        abort_unless((int) $customer->user_id === (int) $user->id, 403);

        if ($customer->events()->exists()) {
            throw ValidationException::withMessages([
                'customer' => 'This customer still has events. Archive the customer instead.',
            ]);
        }

        $customer->delete();

        return back()->with('toast', ['type' => 'success', 'message' => 'Customer deleted.']);
    }

    public function billing(Request $request, BusinessEntitlementService $entitlements, BillingService $billing): Response
    {
        $user = $this->businessUser($request);
        $profile = $user->businessProfile;

        $events = Wedding::query()
            ->where('user_id', $user->id)
            ->where('invitation_mode', '!=', 'card')
            ->latest('id')
            ->limit(50)
            ->get(['id', 'title', 'status', 'site_billing_status', 'site_pack_ends_at', 'live_paused_at']);

        return Inertia::render('business/billing', [
            'profile' => [
                'status' => $profile?->status,
                'plan_key' => $profile?->plan_key,
                'approved' => (bool) $profile?->isApproved(),
            ],
            'wallet' => $billing->messageCredits($user),
            'publish_slots' => $entitlements->remainingPublishes($user),
            'bulk_packs' => collect(config('billing.business_bulk_packs', []))->map(fn (array $pack, string $key) => [
                'id' => $key,
                'name' => $pack['name'],
                'publishes' => $pack['publishes'],
                'live_days' => $pack['live_days'],
                'price_label' => $pack['price_label_inr'],
            ])->values(),
            'credit_packs' => collect(config('billing.business_credit_packs', []))->map(fn (array $pack, string $key) => [
                'id' => $key,
                'name' => $pack['name'],
                'credits' => $pack['credits'],
                'price_label' => $pack['price_label_inr'],
            ])->values(),
            'grants' => UserCoupon::query()
                ->where('user_id', $user->id)
                ->latest('id')
                ->limit(20)
                ->get()
                ->map(fn (UserCoupon $coupon) => [
                    'id' => $coupon->id,
                    'code' => $coupon->code,
                    'grant_type' => $coupon->grant_type ?: 'discount',
                    'label' => (string) ($coupon->meta['label'] ?? $coupon->code),
                    'status' => $coupon->status,
                    'live_days' => $coupon->live_days,
                    'remaining_events' => $coupon->remaining_events,
                ]),
            'allocations' => EventCreditAllocation::query()
                ->where('user_id', $user->id)
                ->latest('id')
                ->limit(30)
                ->get()
                ->map(fn (EventCreditAllocation $row) => [
                    'event_id' => $row->event_id,
                    'allocated' => $row->allocated,
                    'remaining' => $row->remaining,
                ]),
            'events' => $events->map(fn (Wedding $wedding) => [
                'id' => $wedding->id,
                'title' => $wedding->displayTitle(),
                'status' => $wedding->status?->value ?? (string) $wedding->status,
                'billing' => $wedding->site_billing_status,
                'ends_at' => $wedding->site_pack_ends_at?->toIso8601String(),
                'paused' => $wedding->isLivePaused(),
                'live' => $wedding->isGuestAccessible(),
            ]),
            'allow_local_activate' => $billing->allowLocalActivate(),
            'razorpay_ready' => $billing->razorpayReady(),
        ]);
    }

    public function checkoutBulk(Request $request, BillingService $billing): JsonResponse
    {
        $user = $this->businessUser($request);
        app(BusinessEntitlementService::class)->assertApprovedForCommerce($user);
        $data = $request->validate(['sku' => ['required', 'string']]);
        $pack = app(PlanCatalog::class)->businessBulkPack($data['sku']);
        if ($pack === null) {
            return response()->json(['message' => 'Unknown bulk pack.'], 422);
        }

        if ($billing->allowLocalActivate() && ! $billing->razorpayReady()) {
            app(BusinessEntitlementService::class)->grantSlots(
                $user,
                (int) $pack['publishes'],
                (int) $pack['live_days'],
                'bulk',
            );

            return response()->json(['ok' => true, 'local' => true]);
        }

        if (! $billing->razorpayReady()) {
            return response()->json(['message' => 'Checkout isn’t available right now.'], 422);
        }

        return response()->json([
            'checkout' => app(RazorpayService::class)->createBusinessBulkOrder($user, $data['sku']),
            'gateway' => 'razorpay',
        ]);
    }

    public function allocate(Request $request, BusinessCreditService $credits): RedirectResponse
    {
        $user = $this->businessUser($request);
        $data = $request->validate([
            'event_id' => ['required', 'integer'],
            'amount' => ['required', 'integer', 'min:1', 'max:100000'],
        ]);
        $wedding = Wedding::query()->where('user_id', $user->id)->findOrFail($data['event_id']);
        $credits->allocate($user, $wedding, (int) $data['amount']);

        return back()->with('toast', ['type' => 'success', 'message' => 'Credits allocated to the event.']);
    }

    public function reclaim(Request $request, BusinessCreditService $credits): RedirectResponse
    {
        $user = $this->businessUser($request);
        $data = $request->validate(['event_id' => ['required', 'integer']]);
        $wedding = Wedding::query()->where('user_id', $user->id)->findOrFail($data['event_id']);
        $returned = $credits->reclaim($user, $wedding);

        return back()->with('toast', ['type' => 'success', 'message' => $returned.' unused credits returned to the wallet.']);
    }

    public function resubmit(Request $request, BusinessAccountService $accounts): RedirectResponse
    {
        $user = $this->businessUser($request);
        $profile = $user->businessProfile;
        abort_if($profile === null, 404);
        $data = $request->validate([
            'business_name' => ['required', 'string', 'max:160'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
        ]);
        $accounts->resubmit($profile, $data['business_name'], $data['contact_phone'] ?? null);

        return back()->with('toast', ['type' => 'success', 'message' => 'Application resubmitted.']);
    }

    private function businessUser(Request $request): User
    {
        $user = $request->user();
        abort_if($user === null || ! $user->isBusiness(), 403);
        $user->loadMissing('businessProfile');

        return $user;
    }
}
