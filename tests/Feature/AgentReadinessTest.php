<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AgentReadinessTest extends TestCase
{
    use RefreshDatabase;

    public function test_robots_declares_content_signal(): void
    {
        $this->get('/robots.txt')
            ->assertOk()
            ->assertSee('Content-Signal: search=yes', false)
            ->assertSee('ai-train=no', false);
    }

    public function test_sitemap_has_lastmod_for_every_url(): void
    {
        $xml = $this->get('/sitemap.xml')->assertOk()->getContent();

        $urls = substr_count($xml, '<url>');
        $this->assertGreaterThan(10, $urls);
        $this->assertSame($urls, substr_count($xml, '<lastmod>'));
        $this->assertMatchesRegularExpression('#<lastmod>\d{4}-\d{2}-\d{2}</lastmod>#', $xml);
        $this->assertStringContainsString(url('/about'), $xml);
        $this->assertStringContainsString(url('/contact'), $xml);
    }

    public function test_homepage_html_is_server_rendered_for_agents(): void
    {
        $html = $this->get('/')->assertOk()->getContent();

        $this->assertSame(1, preg_match_all('#<h1[\s>]#', $html));
        $this->assertStringContainsString('<title>', $html);
        $this->assertStringContainsString('name="description"', $html);
        $this->assertStringContainsString('rel="canonical" href="'.url('/').'"', $html);

        // JSON-LD parses and covers several schema types incl. Organization.
        preg_match_all('#<script data-inertia="ld-json-\d+" type="application/ld\+json">(.*?)</script>#s', $html, $matches);
        $types = [];
        foreach ($matches[1] as $json) {
            $decoded = json_decode($json, true);
            $this->assertIsArray($decoded, 'JSON-LD must be valid JSON');
            $types[] = $decoded['@type'];
        }
        $this->assertContains('Organization', $types);
        $this->assertContains('WebSite', $types);
        $this->assertContains('FAQPage', $types);
        $this->assertGreaterThanOrEqual(3, count(array_unique($types)));

        // About, contact and legal pages are linked from the homepage.
        foreach (['/about', '/contact', '/terms', '/privacy', '/refund'] as $path) {
            $this->assertStringContainsString('href="'.url($path).'"', $html);
        }

        // Machine-readable contact.
        $this->assertStringContainsString('mailto:'.config('seo.contact_email'), $html);
    }

    public function test_organization_schema_has_same_as_and_contact(): void
    {
        config(['seo.same_as' => ['https://www.instagram.com/invidora']]);

        $html = $this->get('/')->getContent();
        preg_match_all('#<script data-inertia="ld-json-\d+" type="application/ld\+json">(.*?)</script>#s', $html, $matches);

        $org = collect($matches[1])->map(fn ($j) => json_decode($j, true))->firstWhere('@type', 'Organization');

        $this->assertSame(['https://www.instagram.com/invidora'], $org['sameAs']);
        $this->assertSame(config('seo.contact_email'), $org['email']);
        $this->assertSame('customer support', $org['contactPoint'][0]['contactType']);
    }

    public function test_homepage_sends_link_header_for_agents(): void
    {
        $response = $this->get('/');

        $link = (string) $response->headers->get('Link');
        $this->assertStringContainsString('<'.url('/llms.txt').'>; rel="alternate"; type="text/markdown"', $link);
        $this->assertStringContainsString('/.well-known/mcp/server-card.json', $link);
        $this->assertLessThan(1000, strlen($link));
    }

    public function test_llms_txt_is_served(): void
    {
        $this->get('/llms.txt')
            ->assertOk()
            ->assertHeader('Content-Type', 'text/markdown; charset=UTF-8')
            ->assertSee('# '.config('app.name'), false)
            ->assertSee(url('/about'), false)
            ->assertSee(url('/.well-known/mcp/server-card.json'), false);
    }

    public function test_markdown_is_served_when_requested(): void
    {
        $response = $this->get('/', ['Accept' => 'text/markdown']);

        $response->assertOk();
        $this->assertStringStartsWith('text/markdown', (string) $response->headers->get('Content-Type'));
        $this->assertStringContainsString('Accept', (string) $response->headers->get('Vary'));
        $this->assertStringContainsString("\n# ", $response->getContent());
        $this->assertStringNotContainsString('<html', $response->getContent());
    }

    public function test_browsers_still_get_html(): void
    {
        $response = $this->get('/', ['Accept' => 'text/html,application/xhtml+xml,*/*;q=0.8']);

        $this->assertStringStartsWith('text/html', (string) $response->headers->get('Content-Type'));
    }

    public function test_about_and_contact_pages_render(): void
    {
        $this->get('/about')->assertOk()->assertInertia(fn ($page) => $page
            ->component('marketing/about')->where('seo.canonical', url('/about')));
        $this->get('/contact')->assertOk()->assertInertia(fn ($page) => $page
            ->component('marketing/contact')->where('seo.canonical', url('/contact')));
    }

    public function test_mcp_server_card_is_published(): void
    {
        $response = $this->get('/.well-known/mcp/server-card.json')->assertOk();

        $card = $response->json();
        $this->assertSame(config('seo.mcp.name'), $card['name']);
        $this->assertSame(config('seo.mcp.version'), $card['version']);
        $this->assertSame(url('/mcp'), $card['endpoint']);
        $this->assertArrayHasKey('tools', $card['capabilities']);
    }

    public function test_mcp_endpoint_lists_and_runs_tools(): void
    {
        $this->postJson('/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'initialize', 'params' => []])
            ->assertOk()
            ->assertJsonPath('result.serverInfo.name', config('seo.mcp.name'));

        $names = collect($this->postJson('/mcp', ['jsonrpc' => '2.0', 'id' => 2, 'method' => 'tools/list'])
            ->assertOk()->json('result.tools'))->pluck('name');
        $this->assertContains('search_invitation_designs', $names->all());

        $this->postJson('/mcp', [
            'jsonrpc' => '2.0',
            'id' => 3,
            'method' => 'tools/call',
            'params' => ['name' => 'search_invitation_designs', 'arguments' => ['event_type' => 'wedding', 'kind' => 'card', 'limit' => 3]],
        ])
            ->assertOk()
            ->assertJsonPath('result.isError', false)
            ->assertJsonCount(3, 'result.structuredContent.designs');

        $this->postJson('/mcp', ['jsonrpc' => '2.0', 'id' => 4, 'method' => 'nope'])
            ->assertJsonPath('error.code', -32601);
    }
}
