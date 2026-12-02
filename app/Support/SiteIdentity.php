<?php

namespace App\Support;

use App\Services\SiteSettingsService;

/**
 * One place for the public facts about the business so JSON-LD, llms.txt,
 * the MCP card and the footer never drift apart.
 */
class SiteIdentity
{
    public static function name(): string
    {
        return (string) config('app.name', 'Invidora');
    }

    public static function tagline(): string
    {
        return 'Digital invitation cards and guest websites for weddings and celebrations.';
    }

    public static function email(): ?string
    {
        $email = trim((string) config('seo.contact_email'));

        return $email !== '' ? $email : null;
    }

    public static function phone(): ?string
    {
        $phone = trim((string) config('seo.contact_phone'));

        return $phone !== '' ? $phone : null;
    }

    /**
     * @return array{email: string|null, phone: string|null}
     */
    public static function contact(): array
    {
        return ['email' => self::email(), 'phone' => self::phone()];
    }

    /**
     * Social / directory profiles that confirm the entity.
     *
     * @return list<string>
     */
    public static function sameAs(): array
    {
        $urls = array_map(
            static fn (array $item): string => (string) $item['url'],
            app(SiteSettingsService::class)->footerSocialPublic(),
        );

        $urls = array_merge($urls, (array) config('seo.same_as', []));

        return array_values(array_unique(array_filter(
            $urls,
            static fn (string $url): bool => (bool) preg_match('#^https?://#i', $url),
        )));
    }

    /**
     * Core pages an agent (or a person) should be able to reach from the homepage.
     *
     * @return list<array{label: string, path: string}>
     */
    public static function trustLinks(): array
    {
        return [
            ['label' => 'About', 'path' => '/about'],
            ['label' => 'Contact', 'path' => '/contact'],
            ['label' => 'Terms of Service', 'path' => '/terms'],
            ['label' => 'Privacy Policy', 'path' => '/privacy'],
            ['label' => 'Refund Policy', 'path' => '/refund'],
            ['label' => 'Cancellation Policy', 'path' => '/cancellation'],
            ['label' => 'Support', 'path' => '/support'],
        ];
    }
}
