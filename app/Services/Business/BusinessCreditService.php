<?php

namespace App\Services\Business;

use App\Models\EventCreditAllocation;
use App\Models\User;
use App\Models\Wedding;
use App\Services\Billing\BillingService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BusinessCreditService
{
    public function __construct(private BillingService $billing) {}

    public function allocate(User $user, Wedding $wedding, int $amount): EventCreditAllocation
    {
        if (! $user->isBusiness() || (int) $wedding->user_id !== (int) $user->id) {
            throw ValidationException::withMessages([
                'credits' => 'Credits can only be added to this business account’s events.',
            ]);
        }

        app(BusinessEntitlementService::class)->assertApprovedForCommerce($user);

        if (! $wedding->isPublic() || ! $wedding->isGuestAccessible()) {
            throw ValidationException::withMessages([
                'credits' => 'Allocate credits only to a published event that is still live.',
            ]);
        }

        $amount = max(1, $amount);

        return DB::transaction(function () use ($user, $wedding, $amount): EventCreditAllocation {
            $locked = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            if ((int) $locked->message_credits < $amount) {
                throw ValidationException::withMessages([
                    'credits' => 'Not enough message credits in the business wallet.',
                ]);
            }

            $locked->forceFill([
                'message_credits' => (int) $locked->message_credits - $amount,
            ])->save();
            $user->message_credits = $locked->message_credits;

            $allocation = EventCreditAllocation::query()->firstOrNew(['event_id' => $wedding->id]);
            $allocation->user_id = $user->id;
            $allocation->allocated = (int) $allocation->allocated + $amount;
            $allocation->remaining = (int) $allocation->remaining + $amount;
            $allocation->save();

            return $allocation->fresh();
        });
    }

    public function reclaim(User $user, Wedding $wedding): int
    {
        if (! $user->isBusiness() || (int) $wedding->user_id !== (int) $user->id) {
            throw ValidationException::withMessages([
                'credits' => 'Credits can only be reclaimed from this business account’s events.',
            ]);
        }

        if (! $wedding->isLivePaused() && $wedding->isGuestAccessible()) {
            throw ValidationException::withMessages([
                'credits' => 'Pause the event or wait until it ends before reclaiming unused credits.',
            ]);
        }

        return DB::transaction(function () use ($user, $wedding): int {
            $allocation = EventCreditAllocation::query()
                ->where('event_id', $wedding->id)
                ->lockForUpdate()
                ->first();

            $unused = (int) ($allocation?->remaining ?? 0);
            if ($allocation === null || $unused < 1) {
                return 0;
            }

            $allocation->forceFill(['remaining' => 0])->save();
            $this->billing->grantCredits($user, $unused);

            return $unused;
        });
    }

    public function remainingFor(Wedding $wedding): int
    {
        return (int) (EventCreditAllocation::query()->where('event_id', $wedding->id)->value('remaining') ?? 0);
    }

    public function consume(Wedding $wedding, int $amount = 1): bool
    {
        $amount = max(1, $amount);

        return DB::transaction(function () use ($wedding, $amount): bool {
            $allocation = EventCreditAllocation::query()
                ->where('event_id', $wedding->id)
                ->lockForUpdate()
                ->first();

            if ($allocation === null || (int) $allocation->remaining < $amount) {
                return false;
            }

            $allocation->forceFill([
                'remaining' => (int) $allocation->remaining - $amount,
            ])->save();

            return true;
        });
    }

    public function refund(Wedding $wedding, int $amount = 1): void
    {
        EventCreditAllocation::query()
            ->where('event_id', $wedding->id)
            ->increment('remaining', max(1, $amount));
    }
}
