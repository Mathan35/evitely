<?php

namespace App\Support;

/**
 * Approximate dollar value of a rupee price, for visitors outside India.
 * Display only: every charge is made in INR. Keep in step with resources/js/lib/price-hint.ts.
 */
class PriceHint
{
    public static function rate(): float
    {
        $rate = (float) config('billing.display_fx_inr_per_usd', 0);

        return $rate > 0 ? $rate : 0.0;
    }

    /** e.g. "about $1.10", or null when there is nothing useful to show. */
    public static function usd(int|float $paise): ?string
    {
        $rate = self::rate();
        $usd = $rate > 0 ? $paise / 100 / $rate : 0.0;

        if ($usd < 0.01) {
            return null;
        }

        return 'about $'.match (true) {
            $usd < 1 => number_format($usd, 2),
            $usd < 9.95 => number_format(round($usd, 1), 2),
            default => number_format(round($usd)),
        };
    }
}
