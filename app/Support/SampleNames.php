<?php

namespace App\Support;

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

    public static function prefersIndian(?string $country): bool
    {
        $value = strtolower(trim((string) $country));

        if ($value === '') {
            return true;
        }

        return in_array($value, ['in', 'ind', 'india', 'bharat'], true) || str_contains($value, 'india');
    }
}
