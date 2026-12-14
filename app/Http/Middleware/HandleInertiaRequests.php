<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\Auth\SocialAuthService;
use App\Services\Billing\BillingService;
use App\Services\Growth\GrowthService;
use App\Services\HostAlertsService;
use App\Services\Notifications\AppNotificationService;
use App\Services\PlatformReadinessService;
use App\Services\SiteSettingsService;
use App\Support\MarketingAudience;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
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
        $audienceQuery = strtolower(trim((string) $request->query('audience', '')));
        if (in_array($audienceQuery, ['in', 'india', 'indian', 'intl', 'international', 'us', 'uk', 'eu', 'foreign', 'western'], true)) {
            cookie()->queue(cookie(
                'marketing_audience',
                in_array($audienceQuery, ['in', 'india', 'indian'], true) ? 'in' : 'intl',
                60 * 24 * 30,
            ));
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
                'upgrade_url' => route('billing.edit'),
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
            'flash' => array_merge(
                is_array($shared['flash'] ?? null) ? $shared['flash'] : [],
                \Inertia\Inertia::getFlashed($request),
                [
                    'trial_welcome' => (bool) $request->session()->get('trial_welcome', false),
                    'trial_event_limit' => (bool) $request->session()->get('trial_event_limit', false),
                    'toast' => $request->session()->get('toast'),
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
            'siteContact' => \App\Support\SiteIdentity::contact(),
            'marketingAudience' => $audience,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return list<string>
     */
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
