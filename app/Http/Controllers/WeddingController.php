<?php

namespace App\Http\Controllers;

use App\Data\WeddingPageData;
use App\Http\Requests\Weddings\StoreWeddingRequest;
use App\Http\Requests\Weddings\UpdateWeddingRequest;
use App\Models\Wedding;
use App\Services\Billing\BillingService;
use App\Services\Billing\SiteBillingService;
use App\Services\GuestStudioService;
use App\Services\WeddingPublishingService;
use App\Services\WeddingService;
use App\Support\DesignGallery;
use App\Support\EventCatalog;
use App\Support\MarketingAudience;
use App\Support\PublicMedia;
use App\Support\SampleNames;
use App\Support\WeddingGalleryPresentation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WeddingController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('viewAny', Wedding::class);

        $weddings = Wedding::query()
            ->accessibleBy(request()->user())
            ->with(['eventType', 'setting'])
            ->withCount(['guests', 'rsvps'])
            ->latest()
            ->get()
            ->filter(fn (Wedding $wedding): bool => $wedding->isListedInMyEvents())
            ->values()
            ->map(fn (Wedding $wedding): array => [
                'id' => $wedding->id,
                'slug' => $wedding->slug,
                'title' => $wedding->displayTitle(),
                'bride_name' => $wedding->displayBride(),
                'groom_name' => $wedding->displayGroom(),
                'wedding_date' => $wedding->starts_on?->format('Y-m-d'),
                'city' => $wedding->city,
                'status' => $wedding->status->value,
                'live_paused' => $wedding->isLivePaused(),
                'theme' => $wedding->theme,
                'event_type' => $wedding->eventType?->name,
                'invitation_mode' => $wedding->invitation_mode,
                'guests_count' => $wedding->guests_count,
                'rsvps_count' => $wedding->rsvps_count,
            ]);

        $gallery = collect(DesignGallery::occasions());

        $eventTypes = collect(EventCatalog::definitions())
            ->map(function (array $type) use ($gallery): array {
                $occasion = $gallery->first(function (array $row) use ($type): bool {
                    return $row['slug'] === $type['slug']
                        || $row['event_type'] === $type['slug']
                        || in_array($type['slug'], $row['aliases'] ?? [], true);
                });

                return [
                    ...$type,
                    'available' => $occasion !== null,
                    'designs_href' => $occasion ? '/designs/'.$occasion['slug'] : null,
                    'designs_label' => $occasion['name'] ?? null,
                ];
            })
            ->values()
            ->all();

        $user = request()->user();

        return Inertia::render('weddings/index', [
            'weddings' => $weddings,
            'eventTypes' => $eventTypes,
            'businessCustomers' => $user?->isBusiness()
                ? $user->businessCustomers()->whereNull('archived_at')->orderBy('name')->get(['id', 'name'])
                : [],
            'selectedCustomerId' => request()->integer('business_customer_id') ?: null,
            'requiresCustomer' => (bool) $user?->isBusiness(),
        ]);
    }

    public function create(Request $request, WeddingService $weddings, GuestStudioService $guestStudio): Response|RedirectResponse
    {
        if ($request->user() !== null) {
            Gate::authorize('create', Wedding::class);
        }

        // Gallery "Customize" lands here with template query params — jump straight into the editor.
        if ($request->filled('gallery_template') || $request->filled('card_template')) {
            return $this->startFromGallery($request, $weddings, $guestStudio);
        }

        // No gallery handoff params — reopen the studio type picker (auth required for empty create).
        if ($request->user() === null) {
            return redirect()->to('/designs');
        }

        return redirect()->to('/events?create=1');
    }

    private function startFromGallery(
        Request $request,
        WeddingService $weddings,
        GuestStudioService $guestStudio,
    ): RedirectResponse {
        $user = $request->user();
        $billing = app(BillingService::class);
        $eventType = $request->string('event_type')->toString() ?: 'wedding';
        $galleryTemplate = $request->string('gallery_template')->toString();
        $cardTemplate = $request->string('card_template')->toString();
        $mode = $request->string('invitation_mode')->toString();
        if ($mode === '') {
            $mode = $cardTemplate !== '' && $galleryTemplate === '' ? 'card' : 'link';
        }

        if ($user !== null) {
            // Cards are free forever — only guest websites consume the free-trial event slot.
            if (! $billing->canCreateEvent($user, $mode)) {
                Inertia::flash('toast', [
                    'type' => 'info',
                    'message' => 'Your free trial includes one guest website — open it from My Events, or upgrade to create another. Invitation cards stay free.',
                ]);
                session()->flash('trial_event_limit', true);

                return redirect()->to('/events?create=1');
            }

            // Free-trial first site: switching templates replaces the unsaved draft, not block.
            if ($billing->eventLimit($user) !== null && $mode !== 'card') {
                $billing->discardUnlistedDrafts($user);
            }
        } else {
            // One guest draft per browser session — switching templates replaces it.
            $guestStudio->discardSessionDraft($request);
        }

        $theme = $request->string('theme')->toString() ?: 'classic';
        $lookupId = $galleryTemplate !== '' ? $galleryTemplate : $cardTemplate;
        $found = $lookupId !== '' ? DesignGallery::find($lookupId) : null;
        $design = $found['design'] ?? null;
        $sample = is_array($design['sample'] ?? null) ? $design['sample'] : [];
        $hostsLabel = trim((string) ($sample['hosts'] ?? ''));
        $audienceCountry = $request->string('country')->toString()
            ?: (MarketingAudience::countryCode($request) ?? '');
        $sampleCouple = SampleNames::couple($audienceCountry !== '' ? $audienceCountry : null);
        $brideName = trim((string) ($sample['bride'] ?? '')) ?: $sampleCouple['bride'];
        $groomName = trim((string) ($sample['groom'] ?? '')) ?: $sampleCouple['groom'];
        if (trim((string) ($sample['bride'] ?? '')) === '' && trim((string) ($sample['groom'] ?? '')) === '' && $hostsLabel !== '') {
            if (str_contains($hostsLabel, '&')) {
                [$left, $right] = array_map('trim', explode('&', $hostsLabel, 2));
                $brideName = $left !== '' ? $left : $brideName;
                $groomName = $right !== '' ? $right : $groomName;
            } else {
                $brideName = $hostsLabel;
                $groomName = $hostsLabel;
            }
        }
        $headline = trim((string) ($sample['kicker'] ?? $sample['headline'] ?? '')) ?: 'Together with their families';
        $story = trim((string) ($sample['message'] ?? $sample['headline_sub'] ?? $sample['request_line'] ?? '')) ?: null;
        $hostMessage = trim((string) ($sample['request_line'] ?? $sample['compliments'] ?? '')) ?: null;
        $where = trim((string) ($sample['where'] ?? $sample['venue_name'] ?? ''));
        $venueAddress = trim((string) ($sample['venue_address'] ?? '')) ?: null;
        $venueName = null;
        $city = null;
        if ($where !== '') {
            if (str_contains($where, ',')) {
                [$venueName, $city] = array_map('trim', explode(',', $where, 2));
            } else {
                $venueName = $where;
            }
        }
        if (trim((string) ($sample['venue_name'] ?? '')) !== '') {
            $venueName = trim((string) $sample['venue_name']);
        }
        $label = is_array($design) && isset($design['name'])
            ? (string) $design['name']
            : Str::of($lookupId)->afterLast('-')->replace('-', ' ')->title()->toString();
        $typeName = EventCatalog::type($eventType)['name'] ?? Str::title(str_replace('-', ' ', $eventType));

        if ($user !== null && $user->isBusiness() && ! $request->filled('business_customer_id')) {
            return redirect()->to('/business/customers?create_event=1');
        }

        $attributes = [
            'business_customer_id' => $request->integer('business_customer_id') ?: null,
            'event_type' => $eventType,
            'invitation_mode' => $mode,
            'theme' => $theme,
            'title' => trim(($label !== '' ? $label.' · ' : '').$typeName),
            'bride_name' => $brideName,
            'groom_name' => $groomName,
            'headline' => $headline,
            'story' => $story,
            'host_message' => $hostMessage,
            'venue_name' => $venueName,
            'venue_address' => $venueAddress,
            'city' => $city,
            'details' => array_filter([
                'gallery_template' => $galleryTemplate !== '' ? $galleryTemplate : null,
                'card_template' => $cardTemplate !== '' ? $cardTemplate : ($found['invitation_card']['id'] ?? null),
                'editor_saved' => '0',
                // Free-plan defaults — paid packs unlock the full style catalogs.
                'intro_style' => 'gatefold',
                'hero_style' => 'cinema',
                'header_style' => 'opal',
                'gallery_style' => 'mosaic',
                'timer_style' => 'meetcute',
                'site_bg_id' => '',
                'site_bg' => '',
                'site_surface' => '',
                'request_line' => trim((string) ($sample['request_line'] ?? '')) ?: null,
                'message' => trim((string) ($sample['message'] ?? $sample['request_line'] ?? '')) ?: null,
                // The sample's reply-by date and contact address belong to nobody's real event.
                'rsvp_line' => trim((string) ($sample['rsvp_line'] ?? '')) !== '' ? 'Kindly RSVP' : null,
                'dress_code' => trim((string) ($sample['dress_code'] ?? '')) ?: null,
                'event_name' => trim((string) ($sample['event_name'] ?? '')) ?: null,
                'blessing' => trim((string) ($sample['blessing'] ?? '')) ?: null,
                'ceremony_time' => trim((string) ($sample['ceremony_time'] ?? '')) ?: null,
                'reception_time' => trim((string) ($sample['reception_time'] ?? '')) ?: null,
                'hashtag' => trim((string) ($sample['hashtag'] ?? '')) ?: null,
                'gift_note' => trim((string) ($sample['gift_note'] ?? '')) ?: null,
                'compliments' => trim((string) ($sample['compliments'] ?? '')) ?: null,
                'hosted_by' => trim((string) ($sample['hosted_by'] ?? '')) ?: null,
            ], static fn ($value): bool => $value !== null && $value !== ''),
            'card_template' => $cardTemplate !== '' ? $cardTemplate : null,
            'card_format' => $request->string('card_format')->toString() ?: 'portrait',
            'generate_card' => in_array($mode, ['card', 'both'], true),
            'hosts' => [
                ['name' => $brideName, 'role' => 'bride'],
                ['name' => $groomName, 'role' => 'groom'],
            ],
        ];

        $wedding = $user !== null
            ? $weddings->create($user->id, $attributes)
            : $weddings->createGuestDraft($attributes);

        if ($user === null) {
            $guestStudio->bind($request, $wedding);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Template ready — customize your invitation.',
        ]);

        if ($wedding->invitation_mode === 'card') {
            return to_route('weddings.card.edit', $wedding);
        }

        if ($user !== null && ! $user->isBusiness() && ! $billing->isPro($user)) {
            session()->flash('trial_welcome', true);
        }

        return to_route('weddings.edit', $wedding);
    }

    public function store(StoreWeddingRequest $request, WeddingService $weddings): RedirectResponse
    {
        $user = $request->user();

        if ($user === null) {
            abort(403);
        }

        $wedding = $weddings->create($user->id, $request->validated());

        if ($request->boolean('publish')) {
            app(WeddingPublishingService::class)->publish($wedding);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Invitation created.',
        ]);

        if (in_array($wedding->invitation_mode, ['card', 'both'], true)) {
            return to_route('weddings.card.edit', $wedding);
        }

        return to_route('weddings.edit', $wedding);
    }

    public function show(Wedding $wedding, WeddingPageData $pages): Response
    {
        Gate::authorize('view', $wedding);

        return Inertia::render('weddings/show', [
            'wedding' => $pages->owner($wedding),
        ]);
    }

    public function edit(
        Request $request,
        Wedding $wedding,
        WeddingPageData $pages,
        GuestStudioService $guestStudio,
    ): Response|RedirectResponse {
        $guestStudio->authorizeStudioAccess($request, $wedding);

        // Card-only invitations edit in the card studio, not the website editor.
        if ($wedding->invitation_mode === 'card') {
            return to_route('weddings.card.edit', $wedding);
        }

        $wedding->loadMissing('setting');
        $details = is_array($wedding->setting?->details) ? $wedding->setting->details : [];
        $galleryTemplate = trim((string) ($details['gallery_template'] ?? ''));
        $found = $galleryTemplate !== '' ? DesignGallery::find($galleryTemplate) : null;
        $design = is_array($found['design'] ?? null) ? $found['design'] : null;
        $isLink = ($design['kind'] ?? null) === 'link';
        $slug = $isLink ? ($found['slug'] ?? null) : null;

        $user = $request->user();
        $userCards = [];
        $libraryImages = [];

        if ($user !== null) {
            $owned = Wedding::query()
                ->where('user_id', $user->id)
                ->with(['card', 'photos'])
                ->latest('id')
                ->limit(40)
                ->get();

            foreach ($owned as $ownedWedding) {
                $sameEventType = $wedding->event_type_id !== null
                    && $ownedWedding->event_type_id === $wedding->event_type_id;
                $isCurrent = $ownedWedding->id === $wedding->id;

                // Only surface media/cards from the same event type (plus this event).
                if (! $sameEventType && ! $isCurrent) {
                    continue;
                }

                if ($ownedWedding->card) {
                    $userCards[] = [
                        'event_id' => $ownedWedding->id,
                        'title' => $ownedWedding->title ?: $ownedWedding->displayTitle(),
                        'status' => $ownedWedding->card->status,
                        'format' => $ownedWedding->card->format,
                        'width' => $ownedWedding->card->width,
                        'height' => $ownedWedding->card->height,
                        'document' => $ownedWedding->card->document,
                        'preview_path' => PublicMedia::urlIfExists($ownedWedding->card->preview_path),
                        'edit_url' => route('weddings.card.edit', $ownedWedding),
                        'is_current' => $isCurrent,
                        'event_type_id' => $ownedWedding->event_type_id,
                    ];
                }

                if ($ownedWedding->cover_image) {
                    $coverSrc = PublicMedia::urlIfExists($ownedWedding->cover_image);
                    if ($coverSrc) {
                        $libraryImages[] = [
                            'id' => 'cover-'.$ownedWedding->id,
                            'label' => ($ownedWedding->title ?: 'Event').' cover',
                            'src' => $coverSrc,
                            'event_id' => $ownedWedding->id,
                        ];
                    }
                }

                foreach ($ownedWedding->photos as $photo) {
                    $libraryImages[] = [
                        'id' => 'photo-'.$photo->id,
                        'label' => $photo->caption ?: (($ownedWedding->title ?: 'Event').' photo'),
                        'src' => $photo->url(),
                        'event_id' => $ownedWedding->id,
                    ];
                }
            }
        }

        $occasionMeta = DesignGallery::occasion((string) ($slug ?: $wedding->eventType?->slug ?: 'wedding'));
        $previewSlug = is_array($occasionMeta) ? (string) ($occasionMeta['slug'] ?? 'wedding') : 'wedding';
        $heroBust = $previewSlug === 'wedding' ? '?v=18' : '?v=1';
        $heroLibrary = $this->buildHeroLibrary($previewSlug, $heroBust);

        // Resolve the attached card the same way live/preview does, so a related
        // event's saved document is always available even if type filters omit it.
        $selectedUserCard = WeddingGalleryPresentation::selectedUserCard($wedding);

        if ($selectedUserCard !== null) {
            $selectedId = (string) $selectedUserCard['event_id'];
            $alreadyListed = false;
            foreach ($userCards as $cardRow) {
                if ((string) $cardRow['event_id'] === $selectedId) {
                    $alreadyListed = true;
                    break;
                }
            }

            if (! $alreadyListed) {
                array_unshift($userCards, array_merge($selectedUserCard, [
                    'event_type_id' => Wedding::query()->whereKey($selectedUserCard['event_id'])->value('event_type_id'),
                ]));
            } else {
                // Prefer the freshly resolved document over a stale list row.
                foreach ($userCards as $index => $cardRow) {
                    if ((string) $cardRow['event_id'] === $selectedId) {
                        $userCards[$index] = array_merge($cardRow, [
                            'document' => $selectedUserCard['document'],
                            'width' => $selectedUserCard['width'],
                            'height' => $selectedUserCard['height'],
                            'format' => $selectedUserCard['format'],
                            'status' => $selectedUserCard['status'],
                            'preview_path' => $selectedUserCard['preview_path'],
                        ]);
                        break;
                    }
                }
            }
        }

        return Inertia::render('weddings/edit', [
            'wedding' => $pages->owner($wedding),
            'gallerySlug' => $previewSlug,
            // This event's own details as fallbacks, so saving never stores sample people or dates.
            'galleryDesign' => WeddingGalleryPresentation::linkTemplate($wedding)['design'],
            'invitationCard' => null,
            'galleryCards' => [],
            'userCards' => $userCards,
            'selectedUserCard' => $selectedUserCard,
            'libraryImages' => array_merge($heroLibrary, $libraryImages),
            'createCardUrl' => url('/designs/'.$previewSlug.'?tab=cards'),
            'guestStudio' => $wedding->isGuestStudioDraft(),
        ]);
    }

    public function update(
        UpdateWeddingRequest $request,
        Wedding $wedding,
        WeddingService $weddings,
        GuestStudioService $guestStudio,
        BillingService $billing,
        SiteBillingService $siteBilling,
    ): RedirectResponse {
        try {
            $guestStudio->claimOrFail($request, $wedding);
        } catch (ValidationException $e) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $e->errors()['event'][0] ?? 'Could not save this invitation.',
            ]);
            session()->flash('trial_event_limit', true);

            return redirect()
                ->to('/events?create=1')
                ->withErrors($e->errors());
        }

        $wedding->refresh();
        Gate::authorize('update', $wedding);

        $siteBilling->assertCanEditSite($wedding);

        $data = $request->validated();
        $details = is_array($data['details'] ?? null) ? $data['details'] : [];
        $timerStyle = strtolower(trim((string) ($details['timer_style'] ?? '')));
        $freeCountdownStyles = [
            '',
            'meetcute',
            'churchaisle',
            'balloonlift',
            'boardroomdash',
            'nurserdash',
            'party-dash',
            'bridal-dash',
            'grad-dash',
            'house-dash',
            'custom-dash',
        ];
        if ($timerStyle !== '' && ! $siteBilling->state($wedding)->canUsePremium && ! in_array($timerStyle, $freeCountdownStyles, true)) {
            throw ValidationException::withMessages([
                'details.timer_style' => 'This countdown design is included with a paid site plan. Preview it here, then upgrade to save it.',
            ]);
        }
        if (($details['invite_delivery_mode'] ?? null) === 'automated') {
            $billing->assertCanUseAutomated($request->user(), $wedding);
        }

        $weddings->update($wedding, $data);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Saved.',
        ]);

        return back();
    }

    public function destroy(Request $request, Wedding $wedding, WeddingService $weddings, GuestStudioService $guestStudio): RedirectResponse
    {
        if ($wedding->user_id === null) {
            abort_unless($guestStudio->matches($request, $wedding), 403);
            $weddings->delete($wedding);
            $guestStudio->clear($request);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => 'Draft discarded.',
            ]);

            return redirect()->to('/designs');
        }

        Gate::authorize('delete', $wedding);
        $weddings->delete($wedding);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Wedding archived.',
        ]);

        return to_route('weddings.index');
    }

    /**
     * Stock hero picker: zigzag recently updated art with older favourites,
     * then append archived *-classic variants at the end.
     *
     * @return list<array{id: string, label: string, src: string, event_id: null}>
     */
    private function buildHeroLibrary(string $previewSlug, string $heroBust): array
    {
        $previewDir = public_path('images/gallery/previews/'.$previewSlug);
        $fresh = [];
        $existing = [];
        $classic = [];

        if (is_dir($previewDir)) {
            $cutoff = time() - (14 * 24 * 60 * 60);

            foreach (glob($previewDir.DIRECTORY_SEPARATOR.'*-hero-desktop.jpg') ?: [] as $heroFile) {
                $heroStyle = basename((string) $heroFile, '-hero-desktop.jpg');
                if ($heroStyle === '' || str_contains($heroStyle, '/')) {
                    continue;
                }

                $row = [
                    'id' => 'hero-'.$heroStyle,
                    'label' => ucwords(str_replace('-', ' ', $heroStyle)),
                    'src' => '/images/gallery/previews/'.$previewSlug.'/'.$heroStyle.'-hero-desktop.jpg'.$heroBust,
                    'event_id' => null,
                ];

                if (str_contains($heroStyle, '-classic')) {
                    $classic[] = $row;

                    continue;
                }

                $mtime = @filemtime($heroFile) ?: 0;
                if ($mtime >= $cutoff) {
                    $fresh[] = $row;
                } else {
                    $existing[] = $row;
                }
            }
        }

        if ($fresh === [] && $existing === [] && $previewSlug === 'wedding') {
            foreach (MarketingAudience::mixedWeddingStyles() as $heroStyle) {
                $existing[] = [
                    'id' => 'hero-'.$heroStyle,
                    'label' => ucwords(str_replace('-', ' ', $heroStyle)),
                    'src' => '/images/gallery/previews/wedding/'.$heroStyle.'-hero-desktop.jpg'.$heroBust,
                    'event_id' => null,
                ];
            }
        }

        // Prefer marketplace zigzag order when listing wedding stock heroes.
        if ($previewSlug === 'wedding') {
            $byId = [];
            foreach ([...$fresh, ...$existing] as $row) {
                $byId[(string) $row['id']] = $row;
            }

            $ordered = [];
            foreach (MarketingAudience::mixedWeddingStyles() as $style) {
                $id = 'hero-'.$style;
                if (isset($byId[$id])) {
                    $ordered[] = $byId[$id];
                    unset($byId[$id]);
                }
            }

            // Any remaining non-classic (then leftover fresh) stay zigzagged by recency.
            $leftoverFresh = array_values(array_filter($fresh, static fn (array $row): bool => isset($byId[(string) $row['id']])));
            $leftoverExisting = array_values(array_filter($existing, static fn (array $row): bool => isset($byId[(string) $row['id']])));
            foreach (MarketingAudience::zigzag($leftoverFresh, $leftoverExisting) as $row) {
                $id = (string) $row['id'];
                if (isset($byId[$id])) {
                    $ordered[] = $row;
                    unset($byId[$id]);
                }
            }

            return array_values([...$ordered, ...$classic]);
        }

        return array_values([
            ...MarketingAudience::zigzag($fresh, $existing),
            ...$classic,
        ]);
    }
}
