<?php

namespace App\Support;

use App\Http\Controllers\LegalController;
use App\Http\Controllers\SeoPageController;

class MarketingSeo
{
    /**
     * Default social / Open Graph image (absolute URL).
     */
    public static function defaultImage(): string
    {
        return self::absoluteUrl('/images/gallery/wedding/card-black-tie-desktop.jpg');
    }

    /**
     * @param  list<array{q: string, a: string}>|null  $faqs
     * @return array{
     *     title: string,
     *     h1: string,
     *     description: string,
     *     canonical: string,
     *     image: string,
     *     type: string,
     *     robots: string,
     *     faqs: list<array{q: string, a: string}>,
     *     json_ld: list<array<string, mixed>>
     * }
     */
    public static function page(
        string $title,
        string $description,
        string $path = '/',
        ?string $image = null,
        ?array $faqs = null,
        string $type = 'website',
        string $robots = 'index, follow',
        bool $includeOrganization = false,
        ?string $h1 = null,
    ): array {
        $canonical = self::canonical($path);
        $imageUrl = $image ?: self::defaultImage();
        $faqList = $faqs ?? [];

        $jsonLd = [];

        if ($includeOrganization) {
            $jsonLd[] = self::organizationSchema();
            $jsonLd[] = self::websiteSchema($canonical, $description);
            $jsonLd[] = self::webPageSchema($title, $canonical, $description);
            $jsonLd[] = self::webApplicationSchema();
        }

        if ($faqList !== []) {
            $jsonLd[] = self::faqSchema($faqList);
        }

        if ($path !== '/' && $path !== '') {
            $jsonLd[] = self::breadcrumbSchema($title, $canonical);
        }

        return [
            'title' => $title,
            'h1' => $h1 !== null && trim($h1) !== '' ? trim($h1) : $title,
            'description' => $description,
            'canonical' => $canonical,
            'image' => $imageUrl,
            'type' => $type,
            'robots' => $robots,
            'faqs' => $faqList,
            'json_ld' => $jsonLd,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function home(): array
    {
        $trialDays = (int) config('billing.trial_days', 30);

        return self::page(
            'Digital wedding invitations & guest websites',
            "Free invitation cards forever. Build a beautiful guest website with RSVP, maps, and WhatsApp sharing — free for {$trialDays} days, live in minutes.",
            '/',
            null,
            HomeMarketing::faqs(),
            'website',
            'index, follow',
            true,
            'Digital wedding invitations and guest websites for every celebration',
        );
    }

    /**
     * @param  array<string, mixed>  $page
     * @return array<string, mixed>
     */
    public static function seoLanding(string $slug, array $page): array
    {
        $title = (string) ($page['title'] ?? 'Invitation');
        $description = (string) ($page['description'] ?? '');
        $faqs = is_array($page['faqs'] ?? null) ? $page['faqs'] : self::defaultLandingFaqs();

        return self::page(
            $title,
            $description,
            '/'.$slug,
            null,
            $faqs,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public static function designs(): array
    {
        return self::page(
            'Invitation designs for every event',
            'Browse unique event websites and digital cards for weddings, birthdays, corporate events, baby showers, parties, graduations, bridal showers, housewarmings, and custom celebrations.',
            '/designs',
        );
    }

    /**
     * @param  array<string, mixed>|null  $gallery
     * @return array<string, mixed>
     */
    public static function designOccasion(string $slug, ?array $gallery): array
    {
        $heading = is_array($gallery)
            ? (string) ($gallery['heading'] ?? $gallery['name'] ?? 'Invitation designs')
            : 'Invitation designs';
        $description = is_array($gallery)
            ? (string) ($gallery['description'] ?? 'Browse invitation websites and digital cards.')
            : 'Browse invitation websites and digital cards.';

        return self::page($heading, $description, '/designs/'.$slug);
    }

    /**
     * @return array<string, mixed>
     */
    public static function weddingFormats(): array
    {
        return self::page(
            'Choose your wedding invitation format',
            'Compare cinematic invitation cards and full guest websites — RSVP, maps, schedule, and WhatsApp-ready links for your wedding.',
            '/designs/weddings',
        );
    }

    /**
     * @return array<string, mixed>
     */
    public static function legal(string $name, string $path): array
    {
        $app = (string) config('app.name', 'Invidora');

        return self::page(
            "{$name} · {$app}",
            "{$name} for {$app} digital invitations and guest websites.",
            $path,
            null,
            [],
            'website',
            'index, follow',
            false,
            $name,
        );
    }

    /**
     * Absolute URLs for the public XML sitemap, each with a real last-modified date.
     *
     * @return list<array{loc: string, lastmod: string, changefreq: string, priority: string}>
     */
    public static function sitemapEntries(): array
    {
        $home = self::lastmodFromFiles([
            'app/Support/HomeMarketing.php',
            'resources/js/pages/welcome.tsx',
            'config/billing.php',
        ]);
        $gallery = self::lastmodFromFiles(['app/Support/DesignGallery.php']);
        $landing = self::lastmodFromFiles(['app/Http/Controllers/SeoPageController.php']);
        $support = self::lastmodFromFiles(['resources/js/pages/support.tsx', 'app/Http/Controllers/SupportController.php']);
        $coupons = self::lastmodFromFiles(['app/Http/Controllers/CouponPageController.php']);
        $about = self::lastmodFromFiles(['resources/js/pages/marketing/about.tsx']);
        $contact = self::lastmodFromFiles(['resources/js/pages/marketing/contact.tsx']);
        $legal = LegalController::UPDATED;

        $entries = [
            ['loc' => self::absoluteUrl('/'), 'lastmod' => $home, 'changefreq' => 'weekly', 'priority' => '1.0'],
            ['loc' => self::absoluteUrl('/designs'), 'lastmod' => $gallery, 'changefreq' => 'weekly', 'priority' => '0.9'],
            ['loc' => self::absoluteUrl('/designs/weddings'), 'lastmod' => $gallery, 'changefreq' => 'monthly', 'priority' => '0.8'],
            ['loc' => self::absoluteUrl('/about'), 'lastmod' => $about, 'changefreq' => 'monthly', 'priority' => '0.6'],
            ['loc' => self::absoluteUrl('/contact'), 'lastmod' => $contact, 'changefreq' => 'monthly', 'priority' => '0.6'],
            ['loc' => self::absoluteUrl('/privacy'), 'lastmod' => $legal['privacy'], 'changefreq' => 'yearly', 'priority' => '0.3'],
            ['loc' => self::absoluteUrl('/terms'), 'lastmod' => $legal['terms'], 'changefreq' => 'yearly', 'priority' => '0.3'],
            ['loc' => self::absoluteUrl('/cookies'), 'lastmod' => $legal['cookies'], 'changefreq' => 'yearly', 'priority' => '0.3'],
            ['loc' => self::absoluteUrl('/refund'), 'lastmod' => $legal['refund'], 'changefreq' => 'yearly', 'priority' => '0.3'],
            ['loc' => self::absoluteUrl('/cancellation'), 'lastmod' => $legal['cancellation'], 'changefreq' => 'yearly', 'priority' => '0.3'],
            ['loc' => self::absoluteUrl('/coupons'), 'lastmod' => $coupons, 'changefreq' => 'weekly', 'priority' => '0.5'],
            ['loc' => self::absoluteUrl('/support'), 'lastmod' => $support, 'changefreq' => 'monthly', 'priority' => '0.5'],
        ];

        foreach (DesignGallery::occasions() as $occasion) {
            $slug = (string) ($occasion['slug'] ?? '');
            if ($slug === '') {
                continue;
            }
            $entries[] = [
                'loc' => self::absoluteUrl('/designs/'.$slug),
                'lastmod' => $gallery,
                'changefreq' => 'weekly',
                'priority' => '0.8',
            ];
        }

        foreach (array_keys(SeoPageController::pages()) as $page) {
            $entries[] = [
                'loc' => self::absoluteUrl('/'.$page),
                'lastmod' => $landing,
                'changefreq' => 'monthly',
                'priority' => '0.85',
            ];
        }

        return $entries;
    }

    /**
     * Newest modification date (Y-m-d) among the source files that define a page's content.
     *
     * @param  list<string>  $relativePaths
     */
    public static function lastmodFromFiles(array $relativePaths): string
    {
        $newest = 0;

        foreach ($relativePaths as $relative) {
            $path = base_path($relative);
            if (is_file($path)) {
                $newest = max($newest, (int) filemtime($path));
            }
        }

        if ($newest === 0) {
            $newest = (int) filemtime(__FILE__);
        }

        return gmdate('Y-m-d', $newest);
    }

    public static function canonical(string $path): string
    {
        return self::absoluteUrl($path);
    }

    /**
     * Absolute marketing URL pinned to APP_URL outside local/testing so www
     * requests cannot leak a second canonical host into SEO tags or the sitemap.
     */
    public static function absoluteUrl(string $path): string
    {
        $path = '/'.ltrim($path, '/');
        if ($path === '//') {
            $path = '/';
        }

        $root = rtrim((string) config('app.url'), '/');
        if ($root !== '' && ! app()->environment(['local', 'testing'])) {
            return $path === '/' ? $root : $root.$path;
        }

        return $path === '/' ? url('/') : url($path);
    }

    /**
     * @return list<array{q: string, a: string}>
     */
    public static function defaultLandingFaqs(): array
    {
        $trialDays = (int) config('billing.trial_days', 30);
        $guestLimit = (int) config('billing.trial.guest_limit', 100);

        return [
            [
                'q' => 'Are digital invitation cards free?',
                'a' => "Yes. Invitation cards stay free forever on Invidora. Guest websites include a {$trialDays}-day free trial when you publish (up to {$guestLimit} guests).",
            ],
            [
                'q' => 'Do my guests need an account?',
                'a' => 'No. Guests open your link, RSVP, and leave wishes without signing up.',
            ],
            [
                'q' => 'Can I share the invitation on WhatsApp?',
                'a' => 'Yes. Share a personal link from your phone for free, or use optional message credits if you want Invidora to send bulk email, SMS, or WhatsApp invites for you.',
            ],
            [
                'q' => 'What is included in a guest website?',
                'a' => 'Schedule, map, RSVP, gallery, music, and travel notes — one link that works on any phone.',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function organizationSchema(): array
    {
        $contact = SiteIdentity::contact();
        $sameAs = SiteIdentity::sameAs();

        $contactPoint = array_filter([
            '@type' => 'ContactPoint',
            'contactType' => 'customer support',
            'email' => $contact['email'],
            'telephone' => $contact['phone'],
            'url' => url('/contact'),
            'availableLanguage' => ['English', 'Hindi', 'Tamil'],
        ], static fn ($value): bool => $value !== null && $value !== '');

        return array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'Organization',
            '@id' => url('/').'#organization',
            'name' => SiteIdentity::name(),
            'url' => url('/'),
            'logo' => [
                '@type' => 'ImageObject',
                'url' => url('/icons/icon-512.png'),
                'width' => 512,
                'height' => 512,
            ],
            'image' => self::defaultImage(),
            'description' => SiteIdentity::tagline().' Cards are free; guest websites include a free trial.',
            'email' => $contact['email'],
            'telephone' => $contact['phone'],
            'areaServed' => 'Worldwide',
            'contactPoint' => [$contactPoint],
            'sameAs' => $sameAs !== [] ? $sameAs : null,
        ], static fn ($value): bool => $value !== null && $value !== '');
    }

    /**
     * @return array<string, mixed>
     */
    private static function websiteSchema(string $canonical, string $description): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            '@id' => url('/').'#website',
            'name' => SiteIdentity::name(),
            'url' => $canonical,
            'description' => $description,
            'inLanguage' => 'en',
            'publisher' => ['@id' => url('/').'#organization'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function webPageSchema(string $title, string $canonical, string $description): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'WebPage',
            '@id' => $canonical.'#webpage',
            'name' => $title,
            'url' => $canonical,
            'description' => $description,
            'isPartOf' => ['@id' => url('/').'#website'],
            'about' => ['@id' => url('/').'#organization'],
            'primaryImageOfPage' => self::defaultImage(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function webApplicationSchema(): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'WebApplication',
            'name' => SiteIdentity::name(),
            'url' => url('/'),
            'applicationCategory' => 'LifestyleApplication',
            'operatingSystem' => 'Any (web browser, installable PWA)',
            'description' => 'Design digital invitation cards and guest websites with RSVP, schedule, map, gallery and WhatsApp-ready sharing.',
            'offers' => [
                '@type' => 'Offer',
                'price' => '0',
                'priceCurrency' => strtoupper((string) config('billing.currency', 'inr')),
                'description' => 'Invitation cards are free forever. Guest websites include a free trial; paid day packs extend them.',
            ],
            'publisher' => ['@id' => url('/').'#organization'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function breadcrumbSchema(string $title, string $canonical): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'position' => 1, 'name' => SiteIdentity::name(), 'item' => url('/')],
                ['@type' => 'ListItem', 'position' => 2, 'name' => $title, 'item' => $canonical],
            ],
        ];
    }

    /**
     * @param  list<array{q: string, a: string}>  $faqs
     * @return array<string, mixed>
     */
    private static function faqSchema(array $faqs): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'FAQPage',
            'mainEntity' => array_values(array_map(static function (array $faq): array {
                return [
                    '@type' => 'Question',
                    'name' => (string) ($faq['q'] ?? ''),
                    'acceptedAnswer' => [
                        '@type' => 'Answer',
                        'text' => (string) ($faq['a'] ?? ''),
                    ],
                ];
            }, $faqs)),
        ];
    }
}
