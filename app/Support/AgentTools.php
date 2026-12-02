<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Read-only tools shared by the MCP endpoint (/mcp) and the browser WebMCP
 * registration, so both surfaces describe the same capabilities.
 */
class AgentTools
{
    /**
     * @return list<array{name: string, title: string, description: string, inputSchema: array<string, mixed>, annotations: array<string, bool>}>
     */
    public static function definitions(): array
    {
        $eventSlugs = array_values(array_map(
            static fn (array $item): string => (string) $item['slug'],
            DesignGallery::nav(),
        ));

        $readOnly = ['readOnlyHint' => true, 'destructiveHint' => false, 'idempotentHint' => true, 'openWorldHint' => false];

        return [
            [
                'name' => 'get_site_info',
                'title' => 'About Invidora',
                'description' => 'Returns what Invidora is, how pricing works at a high level, how to contact the team, and key page URLs.',
                'inputSchema' => ['type' => 'object', 'properties' => new \stdClass, 'additionalProperties' => false],
                'annotations' => $readOnly,
            ],
            [
                'name' => 'list_event_types',
                'title' => 'List event types',
                'description' => 'Lists the celebration types Invidora has invitation designs for (wedding, birthday, baby shower, and more) with their gallery URLs.',
                'inputSchema' => ['type' => 'object', 'properties' => new \stdClass, 'additionalProperties' => false],
                'annotations' => $readOnly,
            ],
            [
                'name' => 'search_invitation_designs',
                'title' => 'Search invitation designs',
                'description' => 'Searches the public gallery of digital invitation cards and guest-website designs. Filter by event type, kind and a free-text query on design name or style.',
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'event_type' => [
                            'type' => 'string',
                            'enum' => $eventSlugs,
                            'description' => 'Event type slug. Omit to search every event type.',
                        ],
                        'kind' => [
                            'type' => 'string',
                            'enum' => ['card', 'link'],
                            'description' => '"card" = animated invitation card & envelope, "link" = full guest website.',
                        ],
                        'query' => ['type' => 'string', 'description' => 'Matches design name or style, e.g. "elegant" or "floral".'],
                        'limit' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 24, 'default' => 12],
                    ],
                    'additionalProperties' => false,
                ],
                'annotations' => $readOnly,
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    public static function run(string $name, array $arguments = []): array
    {
        return match ($name) {
            'get_site_info' => self::siteInfo(),
            'list_event_types' => ['event_types' => array_map(
                static fn (array $item): array => [
                    'slug' => $item['slug'],
                    'name' => $item['name'],
                    'url' => url($item['href']),
                ],
                DesignGallery::nav(),
            )],
            'search_invitation_designs' => self::searchDesigns($arguments),
            default => throw new InvalidArgumentException("Unknown tool: {$name}"),
        };
    }

    /**
     * @return array<string, mixed>
     */
    private static function siteInfo(): array
    {
        $contact = SiteIdentity::contact();

        return [
            'name' => SiteIdentity::name(),
            'tagline' => SiteIdentity::tagline(),
            'url' => url('/'),
            'pricing' => 'Invitation cards are free. Guest websites include a free trial; paid day packs extend how long a site stays live. See the homepage pricing section for current rates.',
            'features' => ['Animated invitation cards & envelopes', 'Guest websites with countdown, map and schedule', 'RSVP collection', 'WhatsApp-ready sharing', 'Guest photo wall'],
            'contact' => array_filter($contact),
            'pages' => array_map(
                static fn (array $link): array => ['label' => $link['label'], 'url' => url($link['path'])],
                SiteIdentity::trustLinks(),
            ),
            'llms_txt' => url('/llms.txt'),
        ];
    }

    /**
     * @param  array<string, mixed>  $arguments
     * @return array<string, mixed>
     */
    private static function searchDesigns(array $arguments): array
    {
        $eventType = isset($arguments['event_type']) ? strtolower(trim((string) $arguments['event_type'])) : null;
        $kind = isset($arguments['kind']) ? strtolower(trim((string) $arguments['kind'])) : null;
        $query = isset($arguments['query']) ? strtolower(trim((string) $arguments['query'])) : '';
        $limit = max(1, min(24, (int) ($arguments['limit'] ?? 12)));

        if ($kind !== null && ! in_array($kind, ['card', 'link'], true)) {
            throw new InvalidArgumentException('kind must be "card" or "link".');
        }

        $slugs = $eventType !== null && $eventType !== ''
            ? [$eventType]
            : array_map(static fn (array $item): string => (string) $item['slug'], DesignGallery::nav());

        $results = [];
        $total = 0;

        foreach ($slugs as $slug) {
            $gallery = DesignGallery::forSlug($slug);

            if ($gallery === null) {
                throw new InvalidArgumentException("Unknown event_type: {$slug}");
            }

            foreach (['card' => 'cards', 'link' => 'links'] as $designKind => $key) {
                if ($kind !== null && $kind !== $designKind) {
                    continue;
                }

                foreach ($gallery[$key] as $design) {
                    $haystack = strtolower(($design['name'] ?? '').' '.($design['style'] ?? ''));

                    if ($query !== '' && ! str_contains($haystack, $query)) {
                        continue;
                    }

                    $total++;

                    if (count($results) < $limit) {
                        $results[] = [
                            'id' => $design['id'],
                            'name' => $design['name'],
                            'event_type' => $gallery['slug'],
                            'kind' => $designKind,
                            'style' => $design['style'] ?? null,
                            'preview_image' => url((string) ($design['image'] ?? '')),
                            'gallery_url' => url('/designs/'.$gallery['slug']),
                        ];
                    }
                }
            }
        }

        return ['total_matches' => $total, 'returned' => count($results), 'designs' => $results];
    }
}
