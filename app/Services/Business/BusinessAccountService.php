<?php

namespace App\Services\Business;

use App\Models\BusinessProfile;
use App\Models\BusinessPublishSlot;
use App\Models\User;
use App\Notifications\BusinessLoginInvite;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class BusinessAccountService
{
    /**
     * @param  array{name: string, email: string, password?: string|null, business_name: string, contact_phone?: string|null}  $input
     */
    public function register(array $input): User
    {
        return DB::transaction(function () use ($input): User {
            $user = User::query()->create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
                'account_type' => 'business',
                'plan' => 'free',
            ]);

            BusinessProfile::query()->create([
                'user_id' => $user->id,
                'business_name' => $input['business_name'],
                'contact_phone' => $input['contact_phone'] ?? null,
                'status' => BusinessProfile::STATUS_PENDING,
            ]);

            return $user->fresh(['businessProfile']);
        });
    }

    /**
     * @param  array{name: string, email: string, business_name: string, contact_phone?: string|null, plan_key: string, approve?: bool, send_login?: bool}  $input
     * @return array{user: User, set_password_url: string, login_sent: bool}
     */
    public function createByAdmin(array $input, User $admin): array
    {
        if (User::query()->where('email', $input['email'])->exists()) {
            throw ValidationException::withMessages([
                'email' => 'That email already has an account.',
            ]);
        }

        $user = DB::transaction(function () use ($input, $admin): User {
            $user = User::query()->create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => Str::password(32),
                'account_type' => 'business',
                'plan' => 'free',
                'email_verified_at' => now(),
            ]);

            $profile = BusinessProfile::query()->create([
                'user_id' => $user->id,
                'business_name' => $input['business_name'],
                'contact_phone' => $input['contact_phone'] ?? null,
                'status' => BusinessProfile::STATUS_PENDING,
            ]);

            if (($input['approve'] ?? true) === true) {
                $this->approve($profile, $admin, $input['plan_key']);
            }

            return $user->fresh(['businessProfile']);
        });

        $sendLogin = (bool) ($input['send_login'] ?? true);
        $setPasswordUrl = $this->issueSetPasswordLink($user, $sendLogin);

        return [
            'user' => $user,
            'set_password_url' => $setPasswordUrl,
            'login_sent' => $sendLogin,
        ];
    }

    public function issueSetPasswordLink(User $user, bool $sendEmail = true): string
    {
        $token = Password::broker()->createToken($user);
        $url = url(route('password.reset', [
            'token' => $token,
            'email' => $user->email,
        ], false));

        if ($sendEmail) {
            $this->sendLoginInvite($user, $url);
        }

        return $url;
    }

    public function sendLoginInvite(User $user, ?string $setPasswordUrl = null): string
    {
        $url = $setPasswordUrl ?? $this->issueSetPasswordLink($user, false);
        $user->loadMissing('businessProfile');

        try {
            $user->notify(new BusinessLoginInvite(
                setPasswordUrl: $url,
                loginUrl: url(route('login', [], false)),
                businessName: $user->businessProfile?->business_name ?: 'your studio',
            ));
        } catch (Throwable $exception) {
            report($exception);
        }

        return $url;
    }

    public function setPasswordUrl(User $user): string
    {
        return $this->issueSetPasswordLink($user);
    }

    public function approve(
        BusinessProfile $profile,
        User $admin,
        string $planKey,
        ?int $includedPublishes = null,
        ?int $includedLiveDays = null,
        mixed $planEndsAt = null,
    ): void {
        $plan = config('billing.business_plans.'.$planKey);
        if (! is_array($plan)) {
            throw ValidationException::withMessages([
                'plan_key' => 'Choose a business plan.',
            ]);
        }

        $publishes = $includedPublishes ?? (int) ($plan['included_publishes'] ?? 0);
        $liveDays = $includedLiveDays ?? (int) ($plan['included_live_days'] ?? 30);
        $alreadyGranted = (int) BusinessPublishSlot::query()
            ->where('user_id', $profile->user_id)
            ->where('source', 'plan')
            ->where('source_id', $profile->id)
            ->sum('remaining');

        $profile->forceFill([
            'status' => BusinessProfile::STATUS_APPROVED,
            'plan_key' => $planKey,
            'plan_ends_at' => $planEndsAt,
            'included_publishes' => max(0, $publishes),
            'included_live_days' => max(1, min(180, $liveDays)),
            'approved_at' => $profile->approved_at ?? now(),
            'approved_by' => $admin->id,
            'rejection_reason' => null,
        ])->save();

        $delta = max(0, $publishes - $alreadyGranted);
        if ($delta > 0) {
            BusinessPublishSlot::query()->create([
                'user_id' => $profile->user_id,
                'source' => 'plan',
                'source_id' => $profile->id,
                'remaining' => $delta,
                'live_days' => max(1, min(180, $liveDays)),
                'expires_at' => $profile->plan_ends_at,
            ]);
        }
    }

    public function reject(BusinessProfile $profile, string $reason): void
    {
        $profile->forceFill([
            'status' => BusinessProfile::STATUS_REJECTED,
            'rejection_reason' => $reason,
            'plan_key' => null,
        ])->save();
    }

    public function suspend(BusinessProfile $profile): void
    {
        $profile->forceFill([
            'status' => BusinessProfile::STATUS_SUSPENDED,
        ])->save();
    }

    public function resubmit(BusinessProfile $profile, string $businessName, ?string $phone): void
    {
        if ($profile->status !== BusinessProfile::STATUS_REJECTED) {
            throw ValidationException::withMessages([
                'business' => 'Only a rejected business can resubmit.',
            ]);
        }

        $profile->forceFill([
            'business_name' => $businessName,
            'contact_phone' => $phone,
            'status' => BusinessProfile::STATUS_PENDING,
            'rejection_reason' => null,
        ])->save();
    }

    public function convertIndividual(User $user, User $admin, string $businessName, string $planKey): void
    {
        if ($user->isBusiness()) {
            throw ValidationException::withMessages([
                'email' => 'This account is already a business.',
            ]);
        }

        DB::transaction(function () use ($user, $admin, $businessName, $planKey): void {
            $user->forceFill(['account_type' => 'business'])->save();
            $profile = BusinessProfile::query()->create([
                'user_id' => $user->id,
                'business_name' => $businessName,
                'status' => BusinessProfile::STATUS_PENDING,
            ]);
            $this->approve($profile, $admin, $planKey);
        });
    }
}
