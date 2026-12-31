<?php

namespace App\Services\Business;

use App\Models\BusinessProfile;
use App\Models\BusinessPublishSlot;
use App\Models\User;
use App\Models\UserCoupon;
use App\Models\Wedding;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BusinessEntitlementService
{
    /** @var list<string> */
    private const SLOT_ORDER = ['admin', 'coupon', 'plan', 'bulk'];

    public function profile(User $user): ?BusinessProfile
    {
        if (! $user->isBusiness()) {
            return null;
        }

        return $user->relationLoaded('businessProfile')
            ? $user->businessProfile
            : $user->businessProfile()->first();
    }

    public function assertApprovedForCommerce(User $user): void
    {
        $profile = $this->profile($user);
        if ($profile === null || ! $profile->isApproved()) {
            throw ValidationException::withMessages([
                'business' => $this->blockMessage($profile?->status),
            ]);
        }
    }

    public function assertCanPublish(Wedding $wedding): void
    {
        $user = $wedding->user;
        if ($user === null || ! $user->isBusiness()) {
            return;
        }

        $this->assertApprovedForCommerce($user);

        if (($wedding->invitation_mode ?? 'link') === 'card') {
            return;
        }

        if ($this->hasLiveEntitlement($wedding) || $this->hasAttachedPack($wedding)) {
            return;
        }

        if ($this->availableSlot($user) !== null || $this->availableEventCoupon($user) !== null) {
            return;
        }

        throw ValidationException::withMessages([
            'publish' => 'This guest site needs a business publish slot, a paid site pack, or an event coupon before it can go live.',
        ]);
    }

    public function consumeOnPublish(Wedding $wedding): void
    {
        $this->attachEntitlement($wedding, liveNow: true);
    }

    public function attachForSchedule(Wedding $wedding): void
    {
        $this->attachEntitlement($wedding, liveNow: false);
    }

    public function grantSlots(User $user, int $count, int $liveDays, string $source, ?int $sourceId = null, mixed $expiresAt = null): BusinessPublishSlot
    {
        return BusinessPublishSlot::query()->create([
            'user_id' => $user->id,
            'source' => $source,
            'source_id' => $sourceId,
            'remaining' => max(0, $count),
            'live_days' => max(1, min(180, $liveDays)),
            'expires_at' => $expiresAt,
        ]);
    }

    public function remainingPublishes(User $user): int
    {
        $slots = (int) BusinessPublishSlot::query()
            ->where('user_id', $user->id)
            ->where('remaining', '>', 0)
            ->where(function ($query): void {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->sum('remaining');

        $coupons = (int) UserCoupon::query()
            ->where('user_id', $user->id)
            ->where('status', UserCoupon::STATUS_AVAILABLE)
            ->where('grant_type', 'event_count')
            ->where('remaining_events', '>', 0)
            ->where(function ($query): void {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->sum('remaining_events');

        return $slots + $coupons;
    }

    public function hasLiveEntitlement(Wedding $wedding): bool
    {
        $status = (string) ($wedding->site_billing_status ?: '');

        if ($status === 'paid' && ($wedding->site_pack_ends_at === null || $wedding->site_pack_ends_at->isFuture())) {
            return true;
        }

        return $status === 'awaiting_go_live' && filled($wedding->site_pack_sku);
    }

    public function hasAttachedPack(Wedding $wedding): bool
    {
        return filled($wedding->site_pack_paid_at) || filled($wedding->site_pack_sku);
    }

    private function attachEntitlement(Wedding $wedding, bool $liveNow): void
    {
        $user = $wedding->user;
        if ($user === null || ! $user->isBusiness()) {
            return;
        }

        if (($wedding->invitation_mode ?? 'link') === 'card') {
            return;
        }

        if ($this->hasLiveEntitlement($wedding) || $this->hasAttachedPack($wedding)) {
            return;
        }

        DB::transaction(function () use ($wedding, $user, $liveNow): void {
            $slot = $this->lockAvailableSlot($user);
            $days = null;
            $sku = null;

            if ($slot !== null) {
                $slot->decrement('remaining');
                $days = max(1, min(180, (int) $slot->live_days));
                $sku = 'business_'.$slot->source;
            } else {
                $coupon = $this->lockAvailableEventCoupon($user);
                if ($coupon === null) {
                    throw ValidationException::withMessages([
                        'publish' => 'This guest site needs a business publish slot, a paid site pack, or an event coupon before it can go live.',
                    ]);
                }

                $remaining = max(0, (int) $coupon->remaining_events - 1);
                $coupon->forceFill([
                    'remaining_events' => $remaining,
                    'status' => $remaining > 0 ? UserCoupon::STATUS_AVAILABLE : UserCoupon::STATUS_REDEEMED,
                    'redeemed_at' => $remaining > 0 ? $coupon->redeemed_at : now(),
                    'redeemed_event_id' => $wedding->id,
                ])->save();
                $days = max(1, min(180, (int) ($coupon->live_days ?: 30)));
                $sku = 'business_coupon';
            }

            $payload = [
                'site_billing_status' => $liveNow ? 'paid' : 'awaiting_go_live',
                'site_pack_sku' => $sku,
                'site_pack_days' => $days,
                'site_pack_paid_at' => now(),
                'scheduled_publish_status' => $liveNow ? 'published' : ($wedding->scheduled_publish_status ?: 'none'),
            ];

            if ($liveNow) {
                $payload['site_pack_starts_at'] = now();
                $payload['site_pack_ends_at'] = now()->addDays($days);
            } else {
                $payload['site_pack_starts_at'] = null;
                $payload['site_pack_ends_at'] = null;
            }

            $wedding->forceFill($payload)->save();
        });
    }

    private function availableSlot(User $user): ?BusinessPublishSlot
    {
        return $this->slotQuery($user)->first();
    }

    private function lockAvailableSlot(User $user): ?BusinessPublishSlot
    {
        return $this->slotQuery($user)->lockForUpdate()->first();
    }

    private function slotQuery(User $user)
    {
        return BusinessPublishSlot::query()
            ->where('user_id', $user->id)
            ->where('remaining', '>', 0)
            ->where(function ($query): void {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->orderByRaw("case source when 'admin' then 0 when 'coupon' then 1 when 'plan' then 2 when 'bulk' then 3 else 4 end")
            ->orderBy('id');
    }

    private function availableEventCoupon(User $user): ?UserCoupon
    {
        return $this->eventCouponQuery($user)->first();
    }

    private function lockAvailableEventCoupon(User $user): ?UserCoupon
    {
        return $this->eventCouponQuery($user)->lockForUpdate()->first();
    }

    private function eventCouponQuery(User $user)
    {
        return UserCoupon::query()
            ->where('user_id', $user->id)
            ->where('status', UserCoupon::STATUS_AVAILABLE)
            ->where('grant_type', 'event_count')
            ->where('remaining_events', '>', 0)
            ->where(function ($query): void {
                $query->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->orderBy('id');
    }

    private function blockMessage(?string $status): string
    {
        return match ($status) {
            'rejected' => 'This business application was rejected. Update the profile and resubmit.',
            'suspended' => 'This business account is suspended.',
            default => 'Publishing and checkout open after Invidora approves this business account.',
        };
    }
}
