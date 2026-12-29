<?php

namespace App\Support;

use GeoIp2\Database\Reader;
use Illuminate\Http\Request;

/**
 * Visitor country from the local GeoIP file. Never throws: any problem means
 * "unknown", so a missing file or package can never break a page.
 */
class GeoCountry
{
    /** Two-letter lowercase country code, or null when unknown. */
    public static function forRequest(Request $request): ?string
    {
        if (! config('geoip.enabled')) {
            return null;
        }

        return self::lookup((string) $request->ip());
    }

    public static function lookup(string $ip): ?string
    {
        $public = filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
        $path = (string) config('geoip.database');

        if ($public === false || ! is_file($path) || ! class_exists(Reader::class)) {
            return null;
        }

        try {
            $reader = new Reader($path);

            try {
                $code = $reader->country($ip)->country->isoCode;
            } finally {
                $reader->close();
            }
        } catch (\Throwable) {
            return null;
        }

        return is_string($code) && strlen($code) === 2 ? strtolower($code) : null;
    }
}
