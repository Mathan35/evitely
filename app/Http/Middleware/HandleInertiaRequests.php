<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\Auth\SocialAuthService;
use App\Services\Billing\BillingService;
use App\Services\Business\BusinessEntitlementService;
use App\Services\Growth\GrowthService;
use App\Services\HostAlertsService;
use App\Services\Notifications\AppNotificationService;
use App\Services\PlatformReadinessService;
use App\Services\SiteSettingsService;
use App\Support\MarketingAudience;
use App\Support\SiteIdentity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Middleware;
use Laravel\Fortify\Features;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $shared = parent::share($request);
        $billing = null;
        $audience = MarketingAudience::detect($request);

        // Persist explicit ?audience=in|intl so previews stay localized across pages.
        $audienceQuery = $request->query('audience');
        $audienceChoice = MarketingAudience::normalizeChoice(is_string($audienceQuery) ? $audienceQuery : null);
        if ($audienceChoice !== null) {
            cookie()->queue(cookie('marketing_audience', $audienceChoice, 60 * 24 * 30));
        }

        if ($user) {
            $service = app(BillingService::class);
            $billing = [
                'plan' => $service->effectivePlan($user),
                'is_pro' => $service->isPro($user),
                'message_credits' => $service->messageCredits($user),
                'event_limit' => $service->eventLimit($user),
                'events_count' => $service->listedEventCount($user),
                'can_create_event' => $service->canCreateEvent($user),
                'upgrade_url' => $user->isBusiness() ? route('business.billing') : route('billing.edit'),
            ];
        }

        return [
            ...$shared,
            'name' => config('app.name'),
            'auth' => [
                'user' => $user
                    ? [
                        ...$user->toArray(),
                        'plan' => $billing['plan'],
                        'message_credits' => $billing['message_credits'],
                        'is_pro' => $billing['is_pro'],
                    ]
                    : null,
            ],
            'galleryFavoriteIds' => $user
                ? $this->galleryFavoriteIdsFor($user)
                : [],
            'hostAlerts' => $user
                ? app(HostAlertsService::class)->forUser($user)
                : ['total' => 0, 'rsvps' => 0, 'wishes' => 0, 'photos' => 0, 'items' => []],
            'notifications' => $user
                ? app(AppNotificationService::class)->snapshot($user, 8)
                : ['unread' => 0, 'recent' => [], 'cursor' => null],
            'billing' => $billing,
            'business' => $user && $user->isBusiness()
                ? $this->businessProps($user)
                : null,
            'flash' => array_merge(
                is_array($shared['flash'] ?? null) ? $shared['flash'] : [],
                Inertia::getFlashed($request),
                [
                    'trial_welcome' => (bool) $request->session()->get('trial_welcome', false),
                    'trial_event_limit' => (bool) $request->session()->get('trial_event_limit', false),
                    'toast' => $request->session()->get('toast'),
                    'set_password_url' => $request->session()->get('set_password_url'),
                    'publish_growth' => $request->session()->get('publish_growth'),
                    'rsvp_thank_you' => $request->session()->get('rsvp_thank_you'),
                    'support_sent' => (bool) $request->session()->get('support_sent', false),
                ],
            ),
            'growth' => app(GrowthService::class)->publicProps($user),
            'is_platform_admin' => $user
                ? app(PlatformReadinessService::class)->isAdmin($user)
                : false,
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'canRegister' => Features::enabled(Features::registration()),
            'socialProviders' => app(SocialAuthService::class)->enabledProviders(),
            'footerSocial' => app(SiteSettingsService::class)->footerSocialPublic(),
            'siteContact' => SiteIdentity::contact(),
            'marketingAudience' => $audience,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return list<string>
     */
    /**
     * @return array<string, mixed>|null
     */
    private function businessProps(User $user): ?array
    {
        try {
            if (! Schema::hasTable('business_accounts')) {
                return null;
            }
            $user->loadMissing('businessProfile');
            $profile = $user->businessProfile;
            if ($profile === null) {
                return null;
            }

            return [
                'status' => $profile->status,
                'plan_key' => $profile->plan_key,
                'business_name' => $profile->business_name,
                'approved' => $profile->isApproved(),
                'rejection_reason' => $profile->rejection_reason,
                'publish_slots' => app(BusinessEntitlementService::class)->remainingPublishes($user),
            ];
        } catch (\Throwable) {
            return null;
        }
    }

    private function galleryFavoriteIdsFor(User $user): array
    {
        try {
            if (! Schema::hasTable('gallery_favorites')) {
                return [];
            }

            return $user->galleryFavorites()->pluck('design_id')->values()->all();
        } catch (\Throwable) {
            return [];
        }
    }
}
