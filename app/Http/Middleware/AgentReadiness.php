<?php

namespace App\Http\Middleware;

use App\Support\SiteIdentity;
use Closure;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Symfony\Component\HttpFoundation\Response;

/**
 * Makes public HTML pages friendly to AI agents:
 *  - RFC 8288 Link header advertising llms.txt and the MCP server card
 *  - `Accept: text/markdown` content negotiation (Markdown version of the page)
 */
class AgentReadiness
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        if (! $request->isMethod('GET') && ! $request->isMethod('HEAD')) {
            return $response;
        }

        if ($request->header('X-Inertia') || $response->getStatusCode() !== 200) {
            return $response;
        }

        $contentType = (string) $response->headers->get('Content-Type', '');

        if (! str_starts_with(strtolower($contentType), 'text/html')) {
            return $response;
        }

        $page = $this->inertiaPage($response);
        $seo = is_array($page['props']['seo'] ?? null) ? $page['props']['seo'] : null;

        // Only public pages that publish SEO metadata take part.
        if ($seo === null || ! isset($seo['title'])) {
            return $response;
        }

        $response->headers->set('Vary', trim($response->headers->get('Vary', '').', Accept', ', '));
        $response->headers->set('Link', $this->linkHeader());

        if ($this->wantsMarkdown($request)) {
            return $this->markdownResponse($seo);
        }

        return $response;
    }

    /**
     * Deliberately short: large Link headers are rejected by some proxies.
     */
    private function linkHeader(): string
    {
        return implode(', ', [
            '<'.url('/llms.txt').'>; rel="alternate"; type="text/markdown"; title="llms.txt"',
            '<'.url('/.well-known/mcp/server-card.json').'>; rel="describedby"; type="application/json"',
        ]);
    }

    private function wantsMarkdown(Request $request): bool
    {
        $accept = (string) $request->header('Accept', '');

        if (! str_contains(strtolower($accept), 'markdown')) {
            return false;
        }

        $markdownQ = 0.0;
        $htmlQ = 0.0;

        foreach (explode(',', $accept) as $part) {
            $segments = array_map('trim', explode(';', strtolower($part)));
            $type = array_shift($segments);
            $q = 1.0;

            foreach ($segments as $segment) {
                if (str_starts_with($segment, 'q=')) {
                    $q = (float) substr($segment, 2);
                }
            }

            if ($type === 'text/markdown') {
                $markdownQ = max($markdownQ, $q);
            } elseif ($type === 'text/html' || $type === 'application/xhtml+xml') {
                $htmlQ = max($htmlQ, $q);
            }
        }

        return $markdownQ > 0 && $markdownQ >= $htmlQ;
    }

    /**
     * @param  array<string, mixed>  $seo
     */
    private function markdownResponse(array $seo): Response
    {
        $markdown = $this->toMarkdown($seo);

        $response = response($markdown, 200, [
            'Content-Type' => 'text/markdown; charset=UTF-8',
            'Vary' => 'Accept',
            'Link' => $this->linkHeader(),
            'X-Markdown-Tokens' => (string) (int) ceil(mb_strlen($markdown) / 4),
        ]);

        $response->headers->set('Cache-Control', 'public, max-age=300');

        return $response;
    }

    /**
     * @param  array<string, mixed>  $seo
     */
    private function toMarkdown(array $seo): string
    {
        $name = SiteIdentity::name();
        $canonical = (string) ($seo['canonical'] ?? url('/'));
        $lines = [
            '---',
            'title: "'.str_replace('"', '\\"', (string) $seo['title']).'"',
            'canonical: '.$canonical,
            '---',
            '',
            '# '.($seo['h1'] ?? $seo['title']),
            '',
            (string) ($seo['description'] ?? ''),
            '',
        ];

        if (($canonical === url('/')) || rtrim($canonical, '/') === rtrim(url('/'), '/')) {
            $lines[] = SiteIdentity::tagline().' Invitation cards are free; guest websites include a free trial.';
            $lines[] = '';
            $lines[] = '## Event types';

            foreach (\App\Support\DesignGallery::nav() as $item) {
                $lines[] = '- ['.$item['name'].']('.url($item['href']).')';
            }

            $lines[] = '';
        }

        $faqs = is_array($seo['faqs'] ?? null) ? $seo['faqs'] : [];

        if ($faqs !== []) {
            $lines[] = '## Frequently asked questions';
            $lines[] = '';

            foreach ($faqs as $faq) {
                $lines[] = '### '.$faq['q'];
                $lines[] = (string) $faq['a'];
                $lines[] = '';
            }
        }

        $lines[] = "## {$name} links";

        foreach (SiteIdentity::trustLinks() as $link) {
            $lines[] = '- ['.$link['label'].']('.url($link['path']).')';
        }

        $lines[] = '- [llms.txt]('.url('/llms.txt').')';
        $lines[] = '';
        $lines[] = '## Contact';

        $contact = SiteIdentity::contact();
        if ($contact['email']) {
            $lines[] = '- Email: ['.$contact['email'].'](mailto:'.$contact['email'].')';
        }
        if ($contact['phone']) {
            $lines[] = '- Phone: ['.$contact['phone'].'](tel:'.preg_replace('/[^+\d]/', '', $contact['phone']).')';
        }
        $lines[] = '- [Contact page]('.url('/contact').')';
        $lines[] = '';

        return implode("\n", $lines);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function inertiaPage(Response $response): ?array
    {
        $original = method_exists($response, 'getOriginalContent') ? $response->getOriginalContent() : null;

        if ($original instanceof View) {
            $page = $original->getData()['page'] ?? null;

            if (is_array($page)) {
                return $page;
            }
        }

        $content = (string) $response->getContent();

        if (preg_match('#<script data-page="app" type="application/json">(.*?)</script>#s', $content, $match) === 1) {
            $decoded = json_decode($match[1], true);

            return is_array($decoded) ? $decoded : null;
        }

        return null;
    }
}
