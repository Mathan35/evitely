<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Detect whether a visitor likely wants Indian vs international wedding samples.
 *
 * Priority: explicit ?audience= / switcher cookie → CDN country header →
 * IP lookup (GeoCountry) → Accept-Language → India default (primary market).
 *
 * This is the single source for names, sample dates, price hints and phone codes.
 */
class MarketingAudience
{
    public const REGION_IN = 'in';

    public const REGION_INTL = 'intl';

    /** @var list<string> */
    public const WESTERN_WEDDING_STYLES = ['estate', 'golden-hour', 'fairytale'];

    /** @var list<string> */
    public const INDIAN_WEDDING_STYLES = ['glasshouse', 'eucalyptus', 'black-tie'];

    /**
     * @return array{
     *     region: string,
     *     country: string|null,
     *     prefers_indian: bool,
     *     couple: array{bride: string, groom: string},
     *     featured_wedding_styles: list<string>,
     *     source: string,
     *     choice: string,
     *     geo_country: string|null,
     *     people: array<string, string>,
     *     parents: string,
     *     guests: list<string>,
     *     date_style: string,
     *     sample_dates: array{default: array<string, string>, corporate: array<string, string>},
     *     fx_inr_per_usd: float|null,
     *     phone_code: string
     * }
     */
    public static function detect(?Request $request = null): array
    {
        $request ??= request();
        $cached = $request->attributes->get(self::class);

        if (is_array($cached)) {
            return $cached;
        }

        $geoCountry = self::geoCountry($request);
        $choice = self::choice($request);
        [$country, $source] = self::resolveCountry($request, $choice, $geoCountry);

        $audience = self::build(
            self::prefersIndian($country, $request),
            $country,
            self::dateStyle($country, $request),
            $source,
            $choice ?? 'auto',
            $geoCountry,
        );

        $request->attributes->set(self::class, $audience);

        return $audience;
    }

    /**
     * Same visitor (dates, prices), but with Indian samples: used by the Indian SEO landing pages.
     *
     * @return array<string, mixed>
     */
    public static function withIndianSamples(): array
    {
        $current = self::detect();

        return array_replace(
            self::build(true, 'in', $current['date_style'], $current['source'], $current['choice'], $current['geo_country']),
            ['fx_inr_per_usd' => $current['fx_inr_per_usd']],
        );
    }

    /**
     * Run a callback with this audience in place of the visitor's own, so every
     * catalog helper it calls agrees on one version.
     *
     * @template T
     *
     * @param  array<string, mixed>  $audience
     * @param  \Closure(): T  $callback
     * @return T
     */
    public static function using(array $audience, \Closure $callback): mixed
    {
        $attributes = request()->attributes;
        $previous = $attributes->get(self::class);
        $attributes->set(self::class, self::complete($audience));

        try {
            return $callback();
        } finally {
            $previous === null
                ? $attributes->remove(self::class)
                : $attributes->set(self::class, $previous);
        }
    }

    /**
     * Fill in whatever a partial audience leaves out, consistent with its region.
     *
     * @param  array<string, mixed>  $audience
     * @return array<string, mixed>
     */
    public static function complete(array $audience): array
    {
        $indian = (bool) ($audience['prefers_indian'] ?? (($audience['region'] ?? self::REGION_IN) === self::REGION_IN));

        return array_replace(self::build(
            $indian,
            $audience['country'] ?? ($indian ? 'in' : 'us'),
            $audience['date_style'] ?? ($indian ? SampleDates::STYLE_INTL : SampleDates::STYLE_US),
        ), $audience);
    }

    /**
     * @return array<string, mixed>
     */
    private static function build(
        bool $prefersIndian,
        ?string $country,
        string $dateStyle,
        string $source = 'default',
        string $choice = 'auto',
        ?string $geoCountry = null,
    ): array {
        // Only India is billed in its own currency; everyone else gets a dollar estimate.
        $showsHint = $country !== null ? $country !== 'in' : ! $prefersIndian;

        return [
            'region' => $prefersIndian ? self::REGION_IN : self::REGION_INTL,
            'country' => $country,
            'prefers_indian' => $prefersIndian,
            'couple' => SampleNames::couple($prefersIndian ? 'in' : 'us'),
            'featured_wedding_styles' => self::featuredWeddingStyles($prefersIndian),
            'source' => $source,
            'choice' => $choice ?? 'auto',
            'geo_country' => $geoCountry,
            'people' => SampleNames::people($prefersIndian),
            'parents' => SampleNames::parents($prefersIndian),
            'guests' => SampleNames::guests($prefersIndian),
            'date_style' => $dateStyle,
            'sample_dates' => [
                'default' => SampleDates::payload('wedding', $dateStyle),
                'corporate' => SampleDates::payload('corporate', $dateStyle),
            ],
            'fx_inr_per_usd' => $showsHint && PriceHint::rate() > 0 ? PriceHint::rate() : null,
            // A real location beats the chosen version: an Indian family in the US still dials +1.
            'phone_code' => $geoCountry !== null
                ? (DialCode::forCountry($geoCountry) ?? '')
                : ($prefersIndian ? '+91' : ''),
        ];
    }

    /** Cache/index key for anything that embeds localized samples. */
    public static function variant(?array $audience = null): string
    {
        $audience ??= self::detect();

        return implode('-', [
            $audience['region'] ?? self::REGION_IN,
            $audience['date_style'] ?? SampleDates::STYLE_INTL,
            ($audience['fx_inr_per_usd'] ?? null) !== null ? 'usd' : 'inr',
        ]);
    }

    /** @return list<string> */
    public static function variants(): array
    {
        $variants = [];

        foreach ([self::REGION_IN, self::REGION_INTL] as $region) {
            foreach ([SampleDates::STYLE_US, SampleDates::STYLE_INTL] as $style) {
                foreach (['usd', 'inr'] as $currency) {
                    $variants[] = "{$region}-{$style}-{$currency}";
                }
            }
        }

        return $variants;
    }

    /** Normalize a switcher / query value to in, intl, or null when it means nothing. */
    public static function normalizeChoice(?string $value): ?string
    {
        $value = strtolower(trim((string) $value));

        return match (true) {
            in_array($value, ['in', 'india', 'indian'], true) => self::REGION_IN,
            in_array($value, ['intl', 'international', 'us', 'uk', 'eu', 'foreign', 'western'], true) => self::REGION_INTL,
            default => null,
        };
    }

    /**
     * @return list<string>
     */
    public static function featuredWeddingStyles(bool $prefersIndian): array
    {
        // Zigzag primary-market heroes with the other set so home/gallery never
        // list three Western (or three Indian) heroes in a continuous block.
        $primary = $prefersIndian ? self::INDIAN_WEDDING_STYLES : self::WESTERN_WEDDING_STYLES;
        $secondary = $prefersIndian ? self::WESTERN_WEDDING_STYLES : self::INDIAN_WEDDING_STYLES;

        return self::zigzag($primary, $secondary);
    }

    /**
     * Interleave two lists: A0, B0, A1, B1, …
     *
     * String lists are de-duplicated. Nested arrays (hero picker rows) are
     * kept as-is — PHP cannot unique them without an Array-to-string crash.
     *
     * @param  list<mixed>  $primary
     * @param  list<mixed>  $secondary
     * @return list<mixed>
     */
    public static function zigzag(array $primary, array $secondary): array
    {
        $out = [];
        $max = max(count($primary), count($secondary));

        for ($i = 0; $i < $max; $i++) {
            if (array_key_exists($i, $primary)) {
                $out[] = $primary[$i];
            }
            if (array_key_exists($i, $secondary)) {
                $out[] = $secondary[$i];
            }
        }

        $first = $out[0] ?? null;
        if (is_array($first) || is_object($first)) {
            return array_values($out);
        }

        return array_values(array_unique($out, SORT_REGULAR));
    }

    /**
     * Mixed Indian + Western order used on the shared gallery strip.
     *
     * @return list<string>
     */
    public static function mixedWeddingStyles(): array
    {
        return [
            'glasshouse',
            'estate',
            'eucalyptus',
            'golden-hour',
            'black-tie',
            'fairytale',
            'tropical',
            'monochrome',
            'vintage-botanical',
            'foliage',
            'castle',
            'vineyard',
            'rose-gold',
            'secret-garden',
            'cathedral',
            'wonderland',
            'industrial',
            'harvest',
            'celestial',
            'deco',
        ];
    }

    public static function countryCode(?Request $request = null): ?string
    {
        return self::detect($request)['country'];
    }

    private static function choice(Request $request): ?string
    {
        $query = $request->query('audience', '');

        return self::normalizeChoice(is_string($query) ? $query : null)
            ?? self::normalizeChoice(
                is_string($cookie = $request->cookie('marketing_audience')) ? $cookie : null,
            );
    }

    private static function geoCountry(Request $request): ?string
    {
        foreach ([
            'HTTP_CF_IPCOUNTRY',
            'CF-IPCountry',
            'HTTP_CLOUDFRONT_VIEWER_COUNTRY',
            'CloudFront-Viewer-Country',
            'X-Vercel-IP-Country',
            'HTTP_X_COUNTRY_CODE',
            'X-Country-Code',
            'HTTP_X_APPENGINE_COUNTRY',
        ] as $header) {
            $value = $request->server($header) ?? $request->header($header);
            $code = self::normalizeCountryCode(is_string($value) ? $value : null);
            if ($code !== null) {
                return $code;
            }
        }

        return GeoCountry::forRequest($request);
    }

    /**
     * @return array{0: string|null, 1: string}
     */
    private static function resolveCountry(Request $request, ?string $choice, ?string $geoCountry): array
    {
        if ($choice === self::REGION_IN) {
            return ['in', 'override'];
        }

        if ($choice === self::REGION_INTL) {
            // Keep a real non-Indian location so dates still match it.
            $keep = $geoCountry !== null && ! SampleNames::prefersIndian($geoCountry);

            return [$keep ? $geoCountry : 'us', 'override'];
        }

        return $geoCountry !== null ? [$geoCountry, 'geo'] : [null, 'language'];
    }

    private static function prefersIndian(?string $country, Request $request): bool
    {
        return $country !== null
            ? SampleNames::prefersIndian($country)
            : self::languagePrefersIndian($request);
    }

    private static function dateStyle(?string $country, Request $request): string
    {
        if ($country !== null) {
            return $country === 'us' ? SampleDates::STYLE_US : SampleDates::STYLE_INTL;
        }

        return ! self::languagePrefersIndian($request) && str_starts_with((string) (self::languageTags($request)[0] ?? ''), 'en-us')
            ? SampleDates::STYLE_US
            : SampleDates::STYLE_INTL;
    }

    /** @return list<string> */
    private static function languageTags(Request $request): array
    {
        $tags = [];

        foreach (explode(',', strtolower((string) $request->header('Accept-Language', ''))) as $part) {
            $tag = str_replace('_', '-', trim(explode(';', $part)[0]));
            if ($tag !== '' && $tag !== '*') {
                $tags[] = $tag;
            }
        }

        return array_slice($tags, 0, 6);
    }

    private static function languagePrefersIndian(Request $request): bool
    {
        $tags = self::languageTags($request);

        // A South Asian language or locale anywhere in the list is a strong signal,
        // because many Indian browsers list en-US first.
        foreach ($tags as $tag) {
            if (preg_match('/^(hi|ta|te|ml|kn|bn|gu|mr|pa|or|as|ur|ne|si)(-|$)|^en-(in|pk|bd|lk|np)$/', $tag) === 1) {
                return true;
            }
        }

        // Any other language, or English with a region, is international.
        // Plain "en" or no language at all stays with the primary market.
        foreach ($tags as $tag) {
            if ($tag !== 'en') {
                return false;
            }
        }

        return true;
    }

    private static function normalizeCountryCode(?string $value): ?string
    {
        $code = strtolower(trim((string) $value));

        if ($code === '' || $code === 'xx' || $code === 't1' || $code === 'null') {
            return null;
        }

        if (strlen($code) === 2) {
            return $code;
        }

        if (SampleNames::prefersIndian($code)) {
            return 'in';
        }

        return null;
    }
}
