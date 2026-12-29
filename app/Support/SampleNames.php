<?php

namespace App\Support;

/**
 * The one place sample people are named. Used only for marketing samples and
 * placeholders, never for a host's own event.
 */
class SampleNames
{
    /**
     * @return array{bride: string, groom: string}
     */
    public static function couple(?string $country = null): array
    {
        if (self::prefersIndian($country)) {
            return ['bride' => 'Ananya', 'groom' => 'Arjun'];
        }

        return ['bride' => 'Emma', 'groom' => 'Alexander'];
    }

    /**
     * Lead name per occasion slug.
     *
     * @return array<string, string>
     */
    public static function people(bool $indian): array
    {
        return $indian
            ? [
                'birthday' => 'Aarav',
                'baby-shower' => 'Meera',
                'party' => 'Diya',
                'graduation' => 'Aditi',
                'bridal-shower' => 'Ananya',
                'housewarming' => 'Riya',
                'custom' => 'Neel',
            ]
            : [
                'birthday' => 'Leo',
                'baby-shower' => 'Olivia',
                'party' => 'Jordan',
                'graduation' => 'Hannah',
                'bridal-shower' => 'Charlotte',
                'housewarming' => 'Grace',
                'custom' => 'Morgan',
            ];
    }

    /** Both parents for baby shower samples. */
    public static function parents(bool $indian): string
    {
        return self::people($indian)['baby-shower'].' & '.($indian ? 'Kabir' : 'James');
    }

    /**
     * Sample guest list names.
     *
     * @return list<string>
     */
    public static function guests(bool $indian): array
    {
        return $indian
            ? ['Meera Iyer', 'Kabir Shah', 'Ananya Rao', 'Rohan Nair']
            : ['Olivia Bennett', 'James Carter', 'Sophie Allen', 'Daniel Brooks'];
    }

    public static function prefersIndian(?string $country): bool
    {
        $value = strtolower(trim((string) $country));

        if ($value === '') {
            return true;
        }

        // South Asia markets that typically expect Indian wedding sample names.
        if (in_array($value, ['in', 'ind', 'india', 'bharat', 'lk', 'np', 'bd', 'pk'], true)) {
            return true;
        }

        return str_contains($value, 'india');
    }
}
