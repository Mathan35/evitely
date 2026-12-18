<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Detect whether a visitor likely wants Indian vs international wedding samples.
 *
 * Priority: explicit ?audience= / cookie → Cloudflare / CDN country headers →
 * Accept-Language → India default (primary market).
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
     *     source: string
     * }
     */
    public static function detect(?Request $request = null): array
    {
        $request ??= request();
        [$country, $source] = self::resolveCountry($request);
        $prefersIndian = self::prefersIndian($country, $request, $source);
        $couple = SampleNames::couple($prefersIndian ? 'in' : 'us');

        return [
            'region' => $prefersIndian ? self::REGION_IN : self::REGION_INTL,
            'country' => $country,
            'prefers_indian' => $prefersIndian,
            'couple' => $couple,
            'featured_wedding_styles' => self::featuredWeddingStyles($prefersIndian),
            'source' => $source,
        ];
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
        $request ??= request();
        [$country] = self::resolveCountry($request);

        return $country;
    }

    /**
     * @return array{0: string|null, 1: string}
     */
    private static function resolveCountry(Request $request): array
    {
        $override = strtolower(trim((string) $request->query('audience', '')));
        if ($override === '' && $request->hasCookie('marketing_audience')) {
            $override = strtolower(trim((string) $request->cookie('marketing_audience')));
        }

        if (in_array($override, ['in', 'india', 'indian'], true)) {
            return ['in', 'override'];
        }

        if (in_array($override, ['intl', 'international', 'us', 'uk', 'eu', 'foreign', 'western'], true)) {
            return ['us', 'override'];
        }

        foreach ([
            'HTTP_CF_IPCOUNTRY',
            'CF-IPCountry',
            'HTTP_CLOUDFRONT_VIEWER_COUNTRY',
            'CloudFront-Viewer-Country',
            'HTTP_X_COUNTRY_CODE',
            'X-Country-Code',
            'HTTP_X_APPENGINE_COUNTRY',
        ] as $header) {
            $value = $request->server($header) ?? $request->header($header);
            $code = self::normalizeCountryCode(is_string($value) ? $value : null);
            if ($code !== null) {
                return [$code, 'geo'];
            }
        }

        return [null, 'language'];
    }

    private static function prefersIndian(?string $country, Request $request, string $source): bool
    {
        if ($country !== null) {
            return SampleNames::prefersIndian($country);
        }

        if ($source === 'override') {
            return SampleNames::prefersIndian($country);
        }

        return self::languagePrefersIndian($request);
    }

    private static function languagePrefersIndian(Request $request): bool
    {
        $header = strtolower((string) $request->header('Accept-Language', ''));

        if ($header === '') {
            // Primary market default when geo and language are unknown.
            return true;
        }

        // Prefer the first few tags; en-IN / hi / ta signal Indian audience.
        $tags = preg_split('/\s*,\s*/', $header) ?: [];
        foreach (array_slice($tags, 0, 4) as $tag) {
            $tag = trim(explode(';', $tag)[0] ?? '');
            if ($tag === '') {
                continue;
            }

            if (preg_match('/^(hi|ta|te|ml|kn|bn|gu|mr|pa|or)([-_]|$)/', $tag) === 1) {
                return true;
            }

            if (preg_match('/^en[-_]in$/', $tag) === 1) {
                return true;
            }

            // Strong Western locale tags without India.
            if (preg_match('/^(en[-_](us|gb|au|ca|nz)|fr|de|es|it|pt|nl|pl|sv|no|da)([-_]|$)/', $tag) === 1) {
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
