<?php

namespace App\Support;

/** International phone prefix for a country, used to prefill guest phone forms. */
class DialCode
{
    /** @var array<string, string> */
    private const CODES = [
        'ae' => '+971', 'ar' => '+54', 'at' => '+43', 'au' => '+61', 'bd' => '+880', 'be' => '+32',
        'bh' => '+973', 'br' => '+55', 'bt' => '+975', 'ca' => '+1', 'ch' => '+41', 'cl' => '+56',
        'cn' => '+86', 'co' => '+57', 'cy' => '+357', 'cz' => '+420', 'de' => '+49', 'dk' => '+45',
        'eg' => '+20', 'es' => '+34', 'et' => '+251', 'fi' => '+358', 'fj' => '+679', 'fr' => '+33',
        'gb' => '+44', 'gh' => '+233', 'gr' => '+30', 'hk' => '+852', 'hr' => '+385', 'hu' => '+36',
        'id' => '+62', 'ie' => '+353', 'il' => '+972', 'in' => '+91', 'is' => '+354', 'it' => '+39',
        'jo' => '+962', 'jp' => '+81', 'ke' => '+254', 'kr' => '+82', 'kw' => '+965', 'lb' => '+961',
        'lk' => '+94', 'lu' => '+352', 'ma' => '+212', 'mt' => '+356', 'mu' => '+230', 'mv' => '+960',
        'mx' => '+52', 'my' => '+60', 'ng' => '+234', 'nl' => '+31', 'no' => '+47', 'np' => '+977',
        'nz' => '+64', 'om' => '+968', 'pe' => '+51', 'ph' => '+63', 'pk' => '+92', 'pl' => '+48',
        'pt' => '+351', 'qa' => '+974', 'ro' => '+40', 'ru' => '+7', 'sa' => '+966', 'se' => '+46',
        'sg' => '+65', 'th' => '+66', 'tr' => '+90', 'tw' => '+886', 'tz' => '+255', 'ua' => '+380',
        'ug' => '+256', 'us' => '+1', 'vn' => '+84', 'za' => '+27', 'zm' => '+260', 'zw' => '+263',
    ];

    public static function forCountry(?string $country): ?string
    {
        return self::CODES[strtolower(trim((string) $country))] ?? null;
    }
}
