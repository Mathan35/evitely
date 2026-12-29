<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/** Sample event dates: always in the future, written the way the visitor's country writes them. */
class SampleDates
{
    public const STYLE_US = 'us';

    public const STYLE_INTL = 'intl';

    public static function for(string $occasion = 'wedding'): CarbonImmutable
    {
        return MarketingDemos::upcomingDate(
            weekday: $occasion === 'corporate' ? CarbonImmutable::THURSDAY : CarbonImmutable::SATURDAY,
        );
    }

    public static function long(CarbonImmutable $date, string $style): string
    {
        // No comma day-first: InvitationCardFace turns "Saturday, 3 April 2027" into a stacked layout.
        return $date->format($style === self::STYLE_US ? 'l, F j, Y' : 'l j F Y');
    }

    public static function short(CarbonImmutable $date, string $style): string
    {
        return $date->format($style === self::STYLE_US ? 'F j, Y' : 'j F Y');
    }

    /**
     * @return array{date: string, long: string, short: string, weekday: string}
     */
    public static function payload(string $occasion, string $style): array
    {
        $date = self::for($occasion);

        return [
            'date' => $date->toDateString(),
            'long' => self::long($date, $style),
            'short' => self::short($date, $style),
            'weekday' => $date->format('l'),
        ];
    }
}
