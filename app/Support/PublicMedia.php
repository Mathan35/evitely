<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Root-relative public disk URLs that work on any invite host / custom domain.
 */
final class PublicMedia
{
    public static function url(?string $pathOrUrl): ?string
    {
        $value = trim((string) $pathOrUrl);
        if ($value === '') {
            return null;
        }

        if (Str::startsWith($value, ['http://', 'https://'])) {
            $path = parse_url($value, PHP_URL_PATH);

            return is_string($path) && $path !== '' ? $path : $value;
        }

        if (Str::startsWith($value, '/storage/')) {
            return $value;
        }

        if (Str::startsWith($value, '/')) {
            return $value;
        }

        return '/storage/'.ltrim($value, '/');
    }

    public static function exists(?string $pathOrUrl): bool
    {
        $url = self::url($pathOrUrl);
        if ($url === null) {
            return false;
        }

        if (! Str::startsWith($url, '/storage/')) {
            // Packaged marketing assets under /images — assume present.
            return true;
        }

        $relative = ltrim(Str::after($url, '/storage/'), '/');

        return $relative !== '' && Storage::disk('public')->exists($relative);
    }

    public static function urlIfExists(?string $pathOrUrl): ?string
    {
        $url = self::url($pathOrUrl);

        return $url !== null && self::exists($url) ? $url : null;
    }
}
