<?php

namespace App\Services;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use App\Services\Billing\BillingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Session-bound guest drafts: browse/edit UI without login; claim on save/publish.
 *
 * Security: plaintext claim token lives only in the browser session; DB stores SHA-256.
 * Ownership of other users' events is never granted via this path.
 */
class GuestStudioService
{
    public const SESSION_KEY = 'guest_studio_claim';

    public const TTL_HOURS = 72;

    public function bind(Request $request, Wedding $wedding): string
    {
        $token = Str::random(64);

        $wedding->forceFill([
            'guest_claim_token' => hash('sha256', $token),
            'guest_expires_at' => now()->addHours(self::TTL_HOURS),
        ])->save();

        $request->session()->put(self::SESSION_KEY, [
            'wedding_id' => $wedding->id,
            'token' => $token,
        ]);

        return $token;
    }

    public function clear(Request $request): void
    {
        $request->session()->forget(self::SESSION_KEY);
    }

    public function matches(Request $request, Wedding $wedding): bool
    {
        if ($wedding->user_id !== null) {
            return false;
        }

        if ($wedding->status !== WeddingStatus::Draft) {
            return false;
        }

        if ($wedding->guest_expires_at && $wedding->guest_expires_at->isPast()) {
            return false;
        }

        $claim = $request->session()->get(self::SESSION_KEY);
        if (! is_array($claim)) {
            return false;
        }

        if ((int) ($claim['wedding_id'] ?? 0) !== (int) $wedding->id) {
            return false;
        }

        $token = (string) ($claim['token'] ?? '');
        $stored = (string) ($wedding->guest_claim_token ?? '');
        if ($token === '' || $stored === '') {
            return false;
        }

        return hash_equals($stored, hash('sha256', $token));
    }

    public function authorizeStudioAccess(Request $request, Wedding $wedding): void
    {
        $user = $request->user();

        if ($user instanceof User && $wedding->user_id !== null && $wedding->isEditableBy($user)) {
            return;
        }

        // Guest (or logged-in user finishing this browser's draft) with a valid session claim.
        if ($this->matches($request, $wedding)) {
            return;
        }

        abort(403);
    }

    /**
     * Attach the guest draft to the authenticated user after plan checks.
     * No-op when the wedding is already owned and editable by the user.
     */
    public function claimOrFail(Request $request, Wedding $wedding): void
    {
        $user = $request->user();
        if ($user === null) {
            abort(401);
        }

        if ($wedding->user_id !== null) {
            abort_unless($wedding->isEditableBy($user), 403);

            return;
        }

        if (! $this->matches($request, $wedding)) {
            abort(403, 'This draft is no longer available in this browser session.');
        }

        if ($wedding->status !== WeddingStatus::Draft) {
            abort(403);
        }

        $billing = app(BillingService::class);
        $mode = is_string($wedding->invitation_mode) ? $wedding->invitation_mode : 'link';

        // Existing accounts: enforce free-site quota before they can keep this draft.
        $billing->assertCanCreateEvent($user, $mode);

        DB::transaction(function () use ($request, $wedding, $user, $billing, $mode): void {
            if ($billing->eventLimit($user) !== null && $mode !== 'card') {
                $billing->discardUnlistedDrafts($user);
            }

            $locked = Wedding::query()->whereKey($wedding->id)->lockForUpdate()->first();
            if ($locked === null || $locked->user_id !== null) {
                throw ValidationException::withMessages([
                    'event' => 'This draft was already claimed. Open it from My Events.',
                ]);
            }

            if (! $this->matches($request, $locked)) {
                abort(403);
            }

            $locked->forceFill([
                'user_id' => $user->id,
                'guest_claim_token' => null,
                'guest_expires_at' => null,
            ])->save();

            $wedding->refresh();
            $this->clear($request);
        });
    }

    public function discardSessionDraft(Request $request): void
    {
        $claim = $request->session()->get(self::SESSION_KEY);
        $this->clear($request);

        if (! is_array($claim)) {
            return;
        }

        $id = (int) ($claim['wedding_id'] ?? 0);
        if ($id < 1) {
            return;
        }

        $wedding = Wedding::query()->find($id);
        if ($wedding === null || $wedding->user_id !== null) {
            return;
        }

        // Only delete if the token still matches (avoid deleting another session's draft).
        $token = (string) ($claim['token'] ?? '');
        $stored = (string) ($wedding->guest_claim_token ?? '');
        if ($token === '' || $stored === '' || ! hash_equals($stored, hash('sha256', $token))) {
            return;
        }

        $wedding->delete();
    }
}
