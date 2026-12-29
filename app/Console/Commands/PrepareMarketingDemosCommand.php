<?php

namespace App\Console\Commands;

use App\Enums\GuestbookStatus;
use App\Models\EventType;
use App\Models\GuestbookEntry;
use App\Models\User;
use App\Models\Wedding;
use App\Services\Billing\SiteBillingService;
use App\Services\WeddingPublishingService;
use App\Services\WeddingService;
use App\Support\CardLibrary;
use App\Support\DesignGallery;
use App\Support\EventCatalog;
use App\Support\HomeMarketing;
use App\Support\MapLinkFactory;
use App\Support\MarketingDemos;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Maintains a fixed set of studio-owned demo invites.
 * Only events carrying a signed MarketingDemos marker are ever written to.
 */
class PrepareMarketingDemosCommand extends Command
{
    private const RSVP_LEAD_DAYS = 21;

    private const ROLL_WITHIN_DAYS = 35;

    protected $signature = 'marketing:prepare-demos';

    protected $description = 'Create or refresh the dedicated marketing demo invites. Customer events are never touched.';

    public function handle(
        WeddingService $weddings,
        SiteBillingService $siteBilling,
        WeddingPublishingService $publishing,
    ): int {
        $messages = DB::transaction(function () use ($weddings, $siteBilling, $publishing): array {
            $owner = MarketingDemos::ensureOwner();
            $existing = MarketingDemos::all();
            $messages = [];

            foreach (MarketingDemos::KEYS as $key) {
                $demo = $existing->get($key);
                $profile = $this->profile($key);
                $created = $demo === null;
                $demo ??= $this->create($owner, $weddings, $profile);

                $this->fill($demo, $key, $profile, $this->dateFor($demo, $profile['weekday']));

                // Open-ended window on studio-owned demos only, so they never expire.
                $siteBilling->activatePaidWindow($demo->fresh(), $demo->site_pack_starts_at ?? now(), null);
                $demo->forceFill(['live_paused_at' => null])->save();
                $publishing->publish($demo->fresh(), skipBillingHook: true);

                $messages[] = ($created ? 'Created ' : 'Refreshed ').'/invite/'.$demo->slug;
            }

            return $messages;
        });

        HomeMarketing::flushCache();

        foreach ($messages as $message) {
            $this->info($message);
        }
        $this->info('Marketing demos ready. Customer events were not modified.');

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $profile
     */
    private function create(User $owner, WeddingService $weddings, array $profile): Wedding
    {
        if (! EventType::query()->where('slug', $profile['event_type'])->exists()) {
            throw new RuntimeException('Missing event type: '.$profile['event_type']);
        }

        return $weddings->createWithoutQuota($owner->id, [
            'slug' => $profile['slug'],
            'title' => $profile['title'],
            'event_type' => $profile['event_type'],
            'invitation_mode' => 'link',
            'theme' => $profile['theme'],
            'style' => $profile['style'],
            'language' => 'en',
            'timezone' => $profile['timezone'],
            'details' => ['rsvp_reminders_enabled' => '0'],
        ]);
    }

    private function dateFor(Wedding $demo, int $weekday): CarbonImmutable
    {
        if ($demo->starts_on !== null) {
            $current = CarbonImmutable::parse($demo->starts_on->toDateString(), 'UTC');
            if ($current->greaterThan(CarbonImmutable::now('UTC')->addDays(self::ROLL_WITHIN_DAYS))) {
                return $current;
            }
        }

        return MarketingDemos::upcomingDate(90, $weekday);
    }

    /**
     * @param  array<string, mixed>  $profile
     */
    private function fill(Wedding $demo, string $key, array $profile, CarbonImmutable $date): void
    {
        $cardTemplate = (string) (DesignGallery::find($profile['template'])['invitation_card']['id'] ?? '');
        $deadline = $date->subDays(self::RSVP_LEAD_DAYS);
        $schedule = $profile['schedule'];
        [$ceremonyTime, $ceremonyLabel] = $schedule[0];
        [$receptionTime, $receptionLabel] = $schedule[$profile['reception_index']];
        $clock = fn (string $time): string => CarbonImmutable::createFromFormat('H:i', $time)->format('g:i A');
        $dateLabel = $date->format('l, j F Y');

        $place = [
            'venue_name' => $profile['venue'],
            'venue_address' => $profile['address'].', '.$profile['city'],
            'city' => $profile['city'],
            'state' => $profile['state'],
            'country' => $profile['country'],
            'timezone' => $profile['timezone'],
        ];

        $demo->forceFill([
            ...$place,
            'title' => $profile['title'],
            'headline' => $profile['headline'],
            'host_message' => $profile['host_message'],
            'story' => $profile['story'],
            'starts_on' => $date->toDateString(),
            'starts_at' => $ceremonyTime,
            'invitation_mode' => 'both',
        ])->save();

        $demo->hosts()->delete();
        $demo->hosts()->createMany($profile['hosts']);

        // Update in place so per-event calendar links stay stable.
        $rows = $demo->events()->get()->values();
        foreach ($schedule as $index => [$time, $title, $type]) {
            $attributes = [
                ...$place,
                'title' => $title,
                'event_type' => $type,
                'event_date' => $date->toDateString(),
                'start_time' => $time,
                'sort_order' => $index + 1,
                'is_public' => true,
            ];
            isset($rows[$index]) ? $rows[$index]->update($attributes) : $demo->events()->create($attributes);
        }
        $rows->slice(count($schedule))->each->delete();

        $map = MapLinkFactory::url(null, null, $profile['address'].', '.$profile['city'].', '.$profile['state']);
        $block = fn (string $name, string $label, string $time): string => (string) json_encode([
            'title' => $label,
            'name' => $name,
            'time' => $clock($time),
            'address' => $profile['venue'].', '.$place['venue_address'],
            'maps_url' => $map,
        ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        $guests = array_map(fn (array $guest, int $i): array => [
            'id' => 'demo-'.$i,
            'name' => $guest[0],
            'party' => $guest[1],
            'status' => 'Attending',
        ], $profile['guests'], array_keys($profile['guests']));

        $details = [
            'marketing_demo' => MarketingDemos::marker($demo, $key),
            'gallery_template' => $profile['template'],
            'card_template' => $cardTemplate !== '' ? $cardTemplate : 'none',
            'hosts' => $profile['title'],
            'event_name' => $profile['event_name'],
            'kicker_override' => $profile['headline'],
            'headline' => $profile['headline'],
            'blessing' => $profile['headline'],
            'hero_message' => $profile['host_message'],
            'request_line' => $profile['host_message'],
            'story_body' => $profile['story'],
            'message' => $profile['story'],
            'event_line' => $ceremonyLabel.' · '.$date->format('j F Y'),
            'date_label' => $dateLabel,
            'wedding_date_override' => $date->toDateString(),
            'gallery_intro' => $profile['gallery_intro'],
            'guests_intro' => $profile['guests_intro'],
            'guests_json' => (string) json_encode($guests, JSON_UNESCAPED_UNICODE),
            'ceremony_name' => $profile['ceremony'],
            'ceremony_time' => $clock($ceremonyTime),
            'ceremony_address' => $place['venue_address'],
            'ceremony_json' => $block($profile['ceremony'], $ceremonyLabel, $ceremonyTime),
            'reception_name' => $profile['reception'],
            'reception_time' => $receptionLabel.' · '.$clock($receptionTime),
            'reception_address' => $place['venue_address'],
            'reception_json' => $block($profile['reception'], $receptionLabel, $receptionTime),
            'rsvp_line' => 'Kindly RSVP by '.$deadline->format('j F Y'),
            'rsvp_deadline' => $deadline->toDateString(),
            'rsvp_soft_close' => '1',
            'rsvp_reminders_enabled' => '0',
            'photo_wall_enabled' => '0',
            'contact' => '',
            ...$profile['extra'],
        ];

        $sections = array_replace(
            array_fill_keys(config('wedding.sections'), false),
            EventCatalog::sectionsFor($profile['event_type']),
            $profile['sections'],
        );

        $demo->setting()->updateOrCreate([], [
            'details' => $details,
            'sections' => $sections,
            'seo' => [
                'title' => $profile['title'].' | Sample invitation',
                'description' => $profile['seo'],
            ],
        ]);

        if (! $demo->guestbookEntries()->exists()) {
            foreach ($profile['wishes'] as [$name, $message]) {
                // Backdated so seeded wishes never trigger a host digest email.
                $entry = new GuestbookEntry;
                $entry->forceFill([
                    'event_id' => $demo->id,
                    'name' => $name,
                    'message' => $message,
                    'status' => GuestbookStatus::Approved->value,
                    'created_at' => now()->subMonth(),
                    'updated_at' => now()->subMonth(),
                ])->save();
            }
        }

        $demo->refresh();

        if ($cardTemplate !== '') {
            $demo->card()->updateOrCreate([], [
                ...CardLibrary::preset('portrait'),
                'status' => 'generated',
                'document' => CardLibrary::document($demo, $cardTemplate, true),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function profile(string $key): array
    {
        return match ($key) {
            MarketingDemos::WEDDING_IN => [
                'slug' => 'invidora-sample-wedding',
                'event_type' => 'wedding',
                'template' => 'wedding-link-glasshouse',
                'theme' => 'classic',
                'style' => 'indian',
                'weekday' => CarbonImmutable::SUNDAY,
                'title' => 'Karthik & Meera',
                'event_name' => 'Wedding',
                'headline' => 'Together with our families',
                'host_message' => 'Join us for a morning of vows, blessings, and a festive lunch.',
                'story' => 'We met over filter coffee on a rainy evening in Mylapore and talked until the café closed. Five years, two cities, and countless train rides later, we are ready to begin the next chapter. It would mean the world to have you with us.',
                'timezone' => 'Asia/Kolkata',
                'venue' => 'Malligai Mandapam',
                'address' => 'Cathedral Road',
                'city' => 'Chennai',
                'state' => 'Tamil Nadu',
                'country' => 'India',
                'ceremony' => 'Temple Courtyard',
                'reception' => 'Lotus Hall',
                'reception_index' => 3,
                'schedule' => [
                    ['09:00', 'Muhurtham', 'ceremony'],
                    ['12:30', 'Festive lunch', 'lunch'],
                    ['17:30', 'Welcome & music', 'welcome'],
                    ['19:00', 'Reception', 'reception'],
                ],
                'gallery_intro' => 'Wedding moments we love. Tap any frame to open it.',
                'guests_intro' => 'Friends and family joining the celebration.',
                'guests' => [['Lakshmi Iyer', '2 guests'], ['Aravind Krishnan', '3 guests'], ['Sanjay Kumar', '1 guest']],
                'wishes' => [['Paati Visalam', 'May your home always be full of laughter and good filter coffee.'], ['Divya', 'Counting down the days. See you both in Chennai!']],
                'hosts' => [
                    ['name' => 'Meera', 'role' => 'bride', 'sort_order' => 1],
                    ['name' => 'Karthik', 'role' => 'groom', 'sort_order' => 2],
                ],
                'sections' => ['travel' => false, 'accommodation' => false],
                'extra' => ['hashtag' => '#KarthikAndMeera'],
                'seo' => 'A sample Indian wedding invitation website made with Invidora: schedule, venue map, and RSVP in one link.',
            ],
            MarketingDemos::WEDDING_INTL => [
                'slug' => 'invidora-sample-estate-wedding',
                'event_type' => 'wedding',
                'template' => 'wedding-link-estate',
                'theme' => 'classic',
                'style' => 'western',
                'weekday' => CarbonImmutable::SATURDAY,
                'title' => 'James & Eleanor',
                'event_name' => 'Wedding',
                'headline' => 'Together with our families',
                'host_message' => 'Join us for an afternoon of vows on the lawn and dinner under the lights.',
                'story' => 'We met when we both reached for the last copy of the same book in a tiny shop in Bath. Six years later we share one crowded bookshelf, a slightly chaotic garden, and this invitation. We would love you to celebrate with us.',
                'timezone' => 'Europe/London',
                'venue' => 'Hartwell Estate',
                'address' => 'Barnsley',
                'city' => 'Cirencester',
                'state' => 'Gloucestershire',
                'country' => 'United Kingdom',
                'ceremony' => 'Chapel Lawn',
                'reception' => 'Long Gallery',
                'reception_index' => 2,
                'schedule' => [
                    ['14:00', 'Ceremony', 'ceremony'],
                    ['15:30', 'Drinks on the lawn', 'welcome'],
                    ['18:30', 'Reception dinner', 'reception'],
                    ['21:00', 'First dance', 'custom'],
                ],
                'gallery_intro' => 'Wedding moments we love. Tap any frame to open it.',
                'guests_intro' => 'Friends and family joining the celebration.',
                'guests' => [['Olivia Bennett', '2 guests'], ['Theo Clarke', '2 guests'], ['Grace Turner', '1 guest']],
                'wishes' => [['Aunt Margaret', 'So proud of you both. Wishing you a lifetime of happiness.'], ['Theo', 'Best news of the year. We will be the first on the dance floor.']],
                'hosts' => [
                    ['name' => 'Eleanor', 'role' => 'bride', 'sort_order' => 1],
                    ['name' => 'James', 'role' => 'groom', 'sort_order' => 2],
                ],
                'sections' => ['travel' => false, 'accommodation' => false],
                'extra' => ['hashtag' => '#JamesAndEleanor'],
                'seo' => 'A sample wedding invitation website made with Invidora: schedule, venue map, and RSVP in one link.',
            ],
            MarketingDemos::CORPORATE => [
                'slug' => 'invidora-sample-summit',
                'event_type' => 'corporate-event',
                'template' => 'corporate-link-tech-frontier',
                'theme' => 'modern',
                'style' => 'modern',
                'weekday' => CarbonImmutable::THURSDAY,
                'title' => 'Northwind Tech Summit',
                // The corporate template renders the company as the host and event_name beneath it.
                'event_name' => 'Tech Summit',
                'headline' => 'Connect, build, celebrate',
                'host_message' => 'One day of keynotes, hands-on sessions, and an evening reception with our partners.',
                'story' => 'Our annual summit brings product, engineering, and partner teams into one room. Expect a morning keynote on the year ahead, afternoon workshops you can choose on the day, and an evening reception to keep the conversation going.',
                'timezone' => 'America/Chicago',
                'venue' => 'Meridian Hall',
                'address' => '2301 S Martin Luther King Dr',
                'city' => 'Chicago',
                'state' => 'Illinois',
                'country' => 'United States',
                'ceremony' => 'Main Stage',
                'reception' => 'Blue Room',
                'reception_index' => 3,
                'schedule' => [
                    ['09:00', 'Keynote', 'custom'],
                    ['12:30', 'Networking lunch', 'lunch'],
                    ['14:00', 'Workshops', 'custom'],
                    ['18:00', 'Reception', 'reception'],
                ],
                'gallery_intro' => 'A glimpse of the day. Tap any frame to open it.',
                'guests_intro' => 'Colleagues and partners joining the summit.',
                'guests' => [['Maya Chen', '1 guest'], ['Daniel Ortiz', '1 guest'], ['Priya Raman', '2 guests']],
                'wishes' => [],
                'hosts' => [
                    ['name' => 'Northwind', 'role' => 'host', 'sort_order' => 1],
                ],
                'sections' => ['countdown' => true, 'story' => true, 'gallery' => true, 'speakers' => false, 'contact' => false],
                'extra' => [
                    'hosted_by' => 'Northwind',
                    'headline' => 'Northwind Tech Summit',
                    'compliments' => 'Meridian Hall, Chicago',
                ],
                'seo' => 'A sample corporate event website made with Invidora: agenda, venue map, and registration in one link.',
            ],
        };
    }
}
