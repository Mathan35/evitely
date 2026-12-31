<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BusinessProfile;
use App\Models\User;
use App\Services\Admin\AdminAuditLogger;
use App\Services\Billing\BillingService;
use App\Services\Business\BusinessAccountService;
use App\Services\Business\BusinessEntitlementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BusinessController extends Controller
{
    public function index(Request $request): Response
    {
        $status = trim((string) $request->query('status', ''));
        $q = trim((string) $request->query('q', ''));

        $rows = BusinessProfile::query()
            ->with('user')
            ->when(in_array($status, ['pending', 'approved', 'rejected', 'suspended'], true), fn ($query) => $query->where('status', $status))
            ->when($q !== '', function ($query) use ($q): void {
                $query->where(function ($inner) use ($q): void {
                    $inner->where('business_name', 'like', "%{$q}%")
                        ->orWhereHas('user', fn ($user) => $user->where('email', 'like', "%{$q}%")->orWhere('name', 'like', "%{$q}%"));
                });
            })
            ->latest('id')
            ->paginate(30)
            ->withQueryString()
            ->through(fn (BusinessProfile $profile): array => [
                'id' => $profile->id,
                'user_id' => $profile->user_id,
                'business_name' => $profile->business_name,
                'owner' => $profile->user?->name,
                'email' => $profile->user?->email,
                'status' => $profile->status,
                'plan_key' => $profile->plan_key,
                'created_at' => $profile->created_at?->toIso8601String(),
            ]);

        return Inertia::render('admin/businesses/index', [
            'businesses' => $rows,
            'filters' => ['q' => $q, 'status' => $status],
            'plans' => config('billing.business_plans'),
        ]);
    }

    public function show(BusinessProfile $business, BusinessEntitlementService $entitlements, BillingService $billing): Response
    {
        $business->load('user');
        $user = $business->user;

        return Inertia::render('admin/businesses/show', [
            'business' => [
                'id' => $business->id,
                'business_name' => $business->business_name,
                'contact_phone' => $business->contact_phone,
                'status' => $business->status,
                'plan_key' => $business->plan_key,
                'plan_ends_at' => $business->plan_ends_at?->toIso8601String(),
                'included_publishes' => $business->included_publishes,
                'included_live_days' => $business->included_live_days,
                'rejection_reason' => $business->rejection_reason,
                'price_override' => $business->price_override,
                'owner' => $user?->name,
                'email' => $user?->email,
                'user_id' => $user?->id,
                'wallet' => $user ? $billing->messageCredits($user) : 0,
                'publish_slots' => $user ? $entitlements->remainingPublishes($user) : 0,
            ],
            'customers' => $user
                ? $user->businessCustomers()->withCount('events')->latest('id')->limit(50)->get()->map(fn ($c) => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'email' => $c->email,
                    'events_count' => $c->events_count,
                    'archived' => $c->isArchived(),
                ])
                : [],
            'events' => $user
                ? $user->weddings()->latest('id')->limit(40)->get()->map(fn ($w) => [
                    'id' => $w->id,
                    'title' => $w->displayTitle(),
                    'status' => $w->status?->value ?? (string) $w->status,
                    'billing' => $w->site_billing_status,
                    'ends_at' => $w->site_pack_ends_at?->toIso8601String(),
                    'customer_id' => $w->business_customer_id,
                ])
                : [],
            'plans' => config('billing.business_plans'),
            'set_password_url' => session('set_password_url'),
        ]);
    }

    public function store(Request $request, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'business_name' => ['required', 'string', 'max:160'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
            'plan_key' => ['required', Rule::in(array_keys(config('billing.business_plans', [])))],
            'approve' => ['nullable', 'boolean'],
            'send_login' => ['nullable', 'boolean'],
        ]);

        $sendLogin = array_key_exists('send_login', $data)
            ? (bool) $data['send_login']
            : true;

        $created = $accounts->createByAdmin([
            ...$data,
            'approve' => (bool) ($data['approve'] ?? true),
            'send_login' => $sendLogin,
        ], $request->user());

        $audit->log($request->user(), 'business.create', $created['user'], [
            'email' => $created['user']->email,
            'plan_key' => $data['plan_key'],
            'send_login' => $sendLogin,
        ], $request);

        return redirect()
            ->route('admin.businesses.show', $created['user']->businessProfile)
            ->with('toast', [
                'type' => 'success',
                'message' => $sendLogin
                    ? 'Business created. Login email sent to the owner. You can also copy the set-password link.'
                    : 'Business created. Copy the set-password link, or send login from this page.',
            ])
            ->with('set_password_url', $created['set_password_url']);
    }

    public function approve(Request $request, BusinessProfile $business, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $data = $request->validate([
            'plan_key' => ['required', Rule::in(array_keys(config('billing.business_plans', [])))],
            'included_publishes' => ['nullable', 'integer', 'min:0', 'max:500'],
            'included_live_days' => ['nullable', 'integer', 'min:1', 'max:180'],
            'plan_ends_at' => ['nullable', 'date'],
        ]);

        $accounts->approve(
            $business,
            $request->user(),
            $data['plan_key'],
            isset($data['included_publishes']) ? (int) $data['included_publishes'] : null,
            isset($data['included_live_days']) ? (int) $data['included_live_days'] : null,
            $data['plan_ends_at'] ?? null,
        );
        $audit->log($request->user(), 'business.approve', $business, $data, $request);

        return back()->with('toast', ['type' => 'success', 'message' => 'Business approved.']);
    }

    public function reject(Request $request, BusinessProfile $business, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);
        $accounts->reject($business, $data['reason']);
        $audit->log($request->user(), 'business.reject', $business, $data, $request);

        return back()->with('toast', ['type' => 'success', 'message' => 'Business rejected.']);
    }

    public function suspend(Request $request, BusinessProfile $business, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $accounts->suspend($business);
        $audit->log($request->user(), 'business.suspend', $business, [], $request);

        return back()->with('toast', ['type' => 'success', 'message' => 'Business suspended.']);
    }

    public function grant(Request $request, BusinessProfile $business, BusinessEntitlementService $entitlements, BillingService $billing, AdminAuditLogger $audit): RedirectResponse
    {
        $user = $business->user;
        abort_if($user === null, 404);
        $data = $request->validate([
            'publishes' => ['nullable', 'integer', 'min:1', 'max:200'],
            'live_days' => ['nullable', 'integer', 'min:1', 'max:180'],
            'credits' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        if (! empty($data['publishes'])) {
            $entitlements->grantSlots($user, (int) $data['publishes'], (int) ($data['live_days'] ?? $business->included_live_days ?: 30), 'admin', $business->id);
        }
        if (! empty($data['credits'])) {
            $billing->grantCredits($user, (int) $data['credits']);
        }
        $audit->log($request->user(), 'business.grant', $business, $data, $request);

        return back()->with('toast', ['type' => 'success', 'message' => 'Grant applied.']);
    }

    public function passwordLink(Request $request, BusinessProfile $business, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $user = $business->user;
        abort_if($user === null, 404);
        $url = $accounts->issueSetPasswordLink($user, false);
        $audit->log($request->user(), 'business.password_link', $business, [], $request);

        return back()
            ->with('toast', ['type' => 'success', 'message' => 'Set-password link ready to copy.'])
            ->with('set_password_url', $url);
    }

    public function sendLogin(Request $request, BusinessProfile $business, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $user = $business->user;
        abort_if($user === null, 404);
        $url = $accounts->sendLoginInvite($user);
        $audit->log($request->user(), 'business.send_login', $business, [
            'email' => $user->email,
        ], $request);

        return back()
            ->with('toast', ['type' => 'success', 'message' => 'Login email sent to '.$user->email.'.'])
            ->with('set_password_url', $url);
    }

    public function convert(Request $request, User $user, BusinessAccountService $accounts, AdminAuditLogger $audit): RedirectResponse
    {
        $data = $request->validate([
            'business_name' => ['required', 'string', 'max:160'],
            'plan_key' => ['required', Rule::in(array_keys(config('billing.business_plans', [])))],
            'confirm' => ['accepted'],
        ]);
        $accounts->convertIndividual($user, $request->user(), $data['business_name'], $data['plan_key']);
        $audit->log($request->user(), 'business.convert', $user, $data, $request);

        return redirect()->route('admin.businesses.show', $user->fresh()->businessProfile);
    }
}
