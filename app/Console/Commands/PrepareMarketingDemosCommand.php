<?php

namespace App\Console\Commands;

use App\Enums\WeddingStatus;
use App\Models\EventType;
use App\Models\User;
use App\Models\Wedding;
use App\Models\WeddingEvent;
use App\Services\Billing\SiteBillingService;
use App\Services\WeddingPublishingService;
use App\Services\WeddingService;
use App\Support\MarketingAudience;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class PrepareMarketingDemosCommand extends Command
{
    protected $signature = 'marketing:prepare-demos';

    protected $description = 'Repair published marketing sample invites so homepage demos keep future dates, one name set, and real venue copy.';

    public function handle(
        WeddingService $weddings,
        SiteBillingService $siteBilling,
        WeddingPublishingService $publishing,
    ): int {
        $owner = $this->sampleOwner();
        $repaired = 0;

        Wedding::query()
            ->with(['hosts', 'events', 'setting', 'eventType'])
            ->where('status', WeddingStatus::Published)
            ->orderBy('id')
            ->each(function (Wedding $wedding) use (&$repaired, $siteBilling, $publishing): void {
                if (! $this->isMarketingSample($wedding)) {
                    return;
                }

                $this->repairSample($wedding);
                $this->keepSampleLive($wedding->fresh() ?? $wedding, $siteBilling, $publishing);
                $repaired++;
                $this->info('Repaired '.$wedding->slug);
            });

        $weddingSlug = (string) config('wedding.marketing_demo_wedding_slug', 'the-glasshouse-romance-wedding');
        if (! $this->publishedSampleExists($weddingSlug)) {
            $created = $this->createWeddingSample($owner, $weddings, $siteBilling, $publishing, $weddingSlug);
            $this->info('Created '.$created->slug);
        }

        $corporateSlug = (string) config('wedding.marketing_demo_corporate_slug', 'tech-frontier-summit-corporate-event');
        if (! $this->publishedSampleExists($corporateSlug)) {
            $created = $this->createCorporateSample($owner, $weddings, $siteBilling, $publishing, $corporateSlug);
            $this->info('Created '.$created->slug);
        }

        foreach ([MarketingAudience::REGION_IN, MarketingAudience::REGION_INTL] as $region) {
            Cache::forget('home.marketing.payload.v15.'.$region);
        }

        $this->info("Marketing demos ready ({$repaired} repaired).");

        return self::SUCCESS;
    }

    private function sampleOwner(): User
    {
        $email = 'studio-samples@invidora.com';
        $user = User::query()->where('email', $email)->first();

        if ($user !== null) {
            return $user;
        }

        return User::query()->create([
            'name' => 'Invidora Sample Studio',
            'email' => $email,
            'password' => Str::password(24),
            'email_verified_at' => now(),
        ]);
    }

    private function publishedSampleExists(string $slug): bool
    {
        return Wedding::query()
            ->where('status', WeddingStatus::Published)
            ->where(function ($query) use ($slug): void {
                $query->where('slug', $slug)
                    ->orWhere('slug', 'like', $slug.'-%');
            })
            ->exists();
    }

    private function isMarketingSample(Wedding $wedding): bool
    {
        $slug = Str::lower($wedding->slug);
        $title = (string) $wedding->title;
        $weddingDemo = Str::lower((string) config('wedding.marketing_demo_wedding_slug', ''));
        $corporateDemo = Str::lower((string) config('wedding.marketing_demo_corporate_slug', ''));

        if ($weddingDemo !== '' && ($slug === $weddingDemo || str_starts_with($slug, $weddingDemo.'-'))) {
            return true;
        }

        if ($corporateDemo !== '' && ($slug === $corporateDemo || str_starts_with($slug, $corporateDemo.'-'))) {
            return true;
        }

        if (preg_match('/^(the-glasshouse-romance-wedding|black-tie-grandeur-wedding|boho-eucalyptus-wedding)(-\d+)?$/', $slug) === 1) {
            return true;
        }

        if (in_array($slug, ['elena-marcus', 'ananya-vikram-reel'], true) || str_starts_with($slug, 'aria-noah-demo')) {
            return true;
        }

        return str_ends_with($title, ' · Wedding') || str_ends_with($title, ' · Corporate Event');
    }

    private function repairSample(Wedding $wedding): void
    {
        $profile = $this->profileFor($wedding);

        $wedding->forceFill([
            'title' => $profile['title'],
            'headline' => $profile['headline'],
            'host_message' => $profile['host_message'],
            'story' => $profile['story'],
            'starts_on' => $profile['starts_on'],
            'starts_at' => $profile['starts_at'],
            'timezone' => $profile['timezone'],
            'venue_name' => $profile['venue_name'],
            'venue_address' => $profile['venue_address'],
            'city' => $profile['city'],
            'state' => $profile['state'],
            'country' => $profile['country'],
        ])->save();

        $wedding->hosts()->delete();
        $wedding->hosts()->createMany($profile['hosts']);

        foreach ($wedding->events as $index => $event) {
            $event->forceFill([
                'event_date' => $profile['starts_on'],
                'venue_name' => $profile['venue_name'],
                'venue_address' => $profile['venue_address'],
                'city' => $profile['city'],
                'state' => $profile['state'],
                'country' => $profile['country'],
            ])->save();
        }

        $details = is_array($wedding->setting?->details) ? $wedding->setting->details : [];
        $venueAddress = $profile['venue_address']."\n".$profile['city'].', '.$profile['country'];
        $details['hosts'] = $profile['title'];
        $details['hero_message'] = $profile['host_message'];
        $details['story_body'] = $profile['story'];
        $details['message'] = $profile['story'];
        $details['request_line'] = $profile['host_message'];
        $details['contact'] = '';
        $details['contact_phone'] = '';
        $details['rsvp_phone'] = '';
        $details['event_line'] = $profile['event_line'];
        $details['rsvp_line'] = $profile['rsvp_line'];
        $details['date_label'] = $profile['event_line'];
        $details['wedding_date_override'] = $profile['starts_on'];
        $details['ceremony_name'] = $profile['venue_name'];
        $details['ceremony_address'] = $venueAddress;
        $details['reception_name'] = $profile['reception_name'];
        $details['reception_address'] = $venueAddress;
        $details['rsvp_deadline'] = $profile['rsvp_deadline'];
        $details['guests_intro'] = 'Friends and family joining the celebration.';
        $details['ceremony_json'] = $this->rewriteVenueJson(
            $details['ceremony_json'] ?? null,
            $profile['venue_name'],
            $venueAddress,
        );
        $details['reception_json'] = $this->rewriteVenueJson(
            $details['reception_json'] ?? null,
            $profile['reception_name'],
            $venueAddress,
        );
        unset($details['share_public_template']);

        $seo = is_array($wedding->setting?->seo) ? $wedding->setting->seo : [];
        $seo['title'] = $profile['title'];
        $seo['description'] = 'Save the date — celebrate '.$profile['title'].' · '.$profile['city'].'.';

        $wedding->setting()->updateOrCreate([], [
            'details' => $details,
            'seo' => $seo,
        ]);
    }

    private function rewriteVenueJson(mixed $existing, string $name, string $address): string
    {
        $block = [];

        if (is_string($existing) && $existing !== '') {
            $decoded = json_decode($existing, true);
            if (is_array($decoded)) {
                $block = $decoded;
            }
        } elseif (is_array($existing)) {
            $block = $existing;
        }

        $block['name'] = $name;
        $block['address'] = $address;
        $block['maps_url'] = 'https://www.google.com/maps/search/?api=1&query='.rawurlencode($name.' '.$address);

        return json_encode($block, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}';
    }

    /**
     * @return array<string, mixed>
     */
    private function profileFor(Wedding $wedding): array
    {
        $slug = Str::lower($wedding->slug);
        $type = Str::lower((string) ($wedding->eventType?->slug ?? ''));

        if (str_contains($type, 'corporate') || str_contains($slug, 'corporate') || str_contains($slug, 'summit')) {
            return [
                'title' => 'Tech Frontier Summit',
                'headline' => 'Connect, collaborate, celebrate',
                'host_message' => 'Join product, design, and partner teams for a working day and an evening reception.',
                'story' => 'A one-day summit with a morning keynote, afternoon sessions, and a reception for guests travelling in.',
                'starts_on' => '2027-03-18',
                'starts_at' => '09:00',
                'timezone' => 'America/Chicago',
                'venue_name' => 'Meridian Hall',
                'venue_address' => '2301 S King Drive',
                'city' => 'Chicago',
                'state' => 'Illinois',
                'country' => 'United States',
                'event_line' => 'Thursday, 18 March 2027',
                'rsvp_line' => 'Kindly RSVP by 4 March 2027',
                'rsvp_deadline' => '2027-03-04',
                'reception_name' => 'Blue Room',
                'hosts' => [
                    ['name' => 'Tech Frontier Summit', 'role' => 'host', 'sort_order' => 1],
                ],
            ];
        }

        if ($slug === 'ananya-vikram-reel' || str_contains($slug, 'eucalyptus')) {
            return $this->weddingProfile(
                'Ananya & Vikram',
                'Ananya Krishnan',
                'Vikram Menon',
                '2027-02-14',
                'The Leela Palace',
                'Adyar Seaface, MRC Nagar',
                'Chennai',
                'Tamil Nadu',
                'India',
                'Asia/Kolkata',
            );
        }

        if ($slug === 'elena-marcus' || str_starts_with($slug, 'aria-noah-demo')) {
            $bride = $slug === 'elena-marcus' ? 'Elena Rossi' : 'Aria Shah';
            $groom = $slug === 'elena-marcus' ? 'Marcus Chen' : 'Noah Rahman';
            $title = $slug === 'elena-marcus' ? 'Elena & Marcus' : 'Aria & Noah';

            return $this->weddingProfile(
                $title,
                $bride,
                $groom,
                '2027-09-19',
                'Canaves Oia Epitome',
                'Oia, Santorini 847 02',
                'Santorini',
                'South Aegean',
                'Greece',
                'Europe/Athens',
            );
        }

        if (str_contains($slug, 'black-tie')) {
            return $this->weddingProfile(
                'Grace & Michael',
                'Grace Ellison',
                'Michael Hart',
                '2027-11-06',
                'The Grand Ballroom',
                '301 Park Avenue',
                'New York',
                'New York',
                'United States',
                'America/New_York',
            );
        }

        return $this->weddingProfile(
            'Emma & Alexander',
            'Emma Hale',
            'Alexander Quinn',
            '2027-11-20',
            'The Glasshouse Pavilion',
            'Barnsley House, Barnsley',
            'Cirencester',
            'Gloucestershire',
            'United Kingdom',
            'Europe/London',
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function weddingProfile(
        string $title,
        string $bride,
        string $groom,
        string $date,
        string $venue,
        string $address,
        string $city,
        string $state,
        string $country,
        string $timezone,
    ): array {
        $starts = \Carbon\CarbonImmutable::parse($date);

        return [
            'title' => $title,
            'headline' => 'Together with their families',
            'host_message' => 'We would be honoured to celebrate with you.',
            'story' => $title.' invite you to a weekend of vows, dinner, and dancing.',
            'starts_on' => $date,
            'starts_at' => '16:00',
            'timezone' => $timezone,
            'venue_name' => $venue,
            'venue_address' => $address,
            'city' => $city,
            'state' => $state,
            'country' => $country,
            'event_line' => $starts->format('l, j F Y'),
            'rsvp_line' => 'Kindly RSVP by '.$starts->subDays(21)->format('j F Y'),
            'rsvp_deadline' => $starts->subDays(21)->toDateString(),
            'reception_name' => $venue,
            'hosts' => [
                ['name' => $bride, 'role' => 'bride', 'sort_order' => 1],
                ['name' => $groom, 'role' => 'groom', 'sort_order' => 2],
            ],
        ];
    }

    private function createWeddingSample(
        User $owner,
        WeddingService $weddings,
        SiteBillingService $siteBilling,
        WeddingPublishingService $publishing,
        string $slug,
    ): Wedding {
        $profile = $this->weddingProfile(
            'Emma & Alexander',
            'Emma Hale',
            'Alexander Quinn',
            '2027-11-20',
            'The Glasshouse Pavilion',
            'Barnsley House, Barnsley',
            'Cirencester',
            'Gloucestershire',
            'United Kingdom',
            'Europe/London',
        );

        $wedding = $weddings->createWithoutQuota($owner->id, [
            'slug' => $slug,
            'title' => $profile['title'],
            'headline' => $profile['headline'],
            'host_message' => $profile['host_message'],
            'story' => $profile['story'],
            'invitation_mode' => 'both',
            'event_type_id' => EventType::query()->where('slug', 'wedding')->value('id'),
            'starts_on' => $profile['starts_on'],
            'starts_at' => $profile['starts_at'],
            'timezone' => $profile['timezone'],
            'venue_name' => $profile['venue_name'],
            'venue_address' => $profile['venue_address'],
            'city' => $profile['city'],
            'state' => $profile['state'],
            'country' => $profile['country'],
            'theme' => 'classic',
            'style' => 'western',
            'language' => 'en',
            'bride_name' => 'Emma Hale',
            'groom_name' => 'Alexander Quinn',
            'details' => [
                'gallery_template' => 'wedding-link-glasshouse',
                'hosts' => $profile['title'],
            ],
        ]);

        $this->ensurePublished($wedding, $siteBilling, $publishing);

        return $wedding->fresh() ?? $wedding;
    }

    private function createCorporateSample(
        User $owner,
        WeddingService $weddings,
        SiteBillingService $siteBilling,
        WeddingPublishingService $publishing,
        string $slug,
    ): Wedding {
        $wedding = $weddings->createWithoutQuota($owner->id, [
            'slug' => $slug,
            'title' => 'Tech Frontier Summit',
            'headline' => 'Connect, collaborate, celebrate',
            'invitation_mode' => 'link',
            'event_type_id' => EventType::query()->where('slug', 'corporate')->value('id')
                ?? EventType::query()->where('slug', 'corporate-event')->value('id'),
            'starts_on' => '2027-03-18',
            'starts_at' => '09:00',
            'timezone' => 'America/Chicago',
            'venue_name' => 'Meridian Hall',
            'venue_address' => '2301 S King Drive',
            'city' => 'Chicago',
            'state' => 'Illinois',
            'country' => 'United States',
            'theme' => 'classic',
            'language' => 'en',
            'host_name' => 'Tech Frontier Summit',
            'details' => [
                'gallery_template' => 'corporate-link-tech-frontier',
            ],
        ]);

        if ($wedding->events()->count() === 0) {
            WeddingEvent::query()->create([
                'event_id' => $wedding->id,
                'title' => 'Keynote',
                'event_type' => 'ceremony',
                'event_date' => '2027-03-18',
                'start_time' => '09:00',
                'timezone' => 'America/Chicago',
                'venue_name' => 'Meridian Hall',
                'city' => 'Chicago',
                'country' => 'United States',
                'sort_order' => 1,
                'is_public' => true,
            ]);
        }

        $this->ensurePublished($wedding, $siteBilling, $publishing);

        return $wedding->fresh() ?? $wedding;
    }

    private function ensurePublished(
        Wedding $wedding,
        SiteBillingService $siteBilling,
        WeddingPublishingService $publishing,
    ): void {
        $this->keepSampleLive($wedding, $siteBilling, $publishing);
    }

    private function keepSampleLive(
        Wedding $wedding,
        SiteBillingService $siteBilling,
        WeddingPublishingService $publishing,
    ): void {
        $siteBilling->activatePaidWindow($wedding->fresh(), now(), now()->addYear());
        $wedding->forceFill(['live_paused_at' => null])->save();
        $publishing->publish($wedding->fresh(), skipBillingHook: true);
    }
}
