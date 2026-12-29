<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MarketingSeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_sitemap_lists_core_marketing_urls(): void
    {
        $response = $this->get('/sitemap.xml');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'application/xml; charset=UTF-8');
        $response->assertSee('<urlset', false);
        $response->assertSee(url('/'), false);
        $response->assertSee(url('/designs'), false);
        $response->assertSee(url('/indian-wedding-invitation'), false);
        $response->assertSee(url('/wedding-rsvp'), false);
        $response->assertSee(url('/privacy'), false);
    }

    public function test_robots_txt_points_at_sitemap_and_blocks_studio(): void
    {
        $response = $this->get('/robots.txt');

        $response->assertOk();
        $response->assertSee('Sitemap: '.url('/sitemap.xml'), false);
        $response->assertSee('Disallow: /admin', false);
        $response->assertSee('Disallow: /dashboard', false);
        $response->assertSee('Disallow: /events', false);
    }

    public function test_home_payload_includes_search_console_seo(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('welcome')
                ->has('seo.title')
                ->has('seo.description')
                ->has('seo.canonical')
                ->has('seo.image')
                ->has('seo.json_ld')
                ->where('seo.canonical', url('/'))
                ->has('seo.faqs.0.q')
                ->has('seo.json_ld.0.@type'));
    }

    public function test_seo_landing_includes_canonical_and_faq_schema(): void
    {
        $this->get(route('seo.indian-wedding-invitation'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('seo/landing')
                ->has('seo')
                ->has('seo.json_ld.0')
                ->has('seo.faqs.0.q')
                ->where('seo.canonical', url('/indian-wedding-invitation'))
                ->where('seo.json_ld.0.@type', 'FAQPage')
                ->has('page.body_more')
                ->has('page.sample_href')
                ->where('page.sample_label', 'Open a live wedding sample'));
    }

    public function test_money_landers_include_sample_links_and_honest_pricing(): void
    {
        foreach ([
            'whatsapp-wedding-invitation',
            'free-wedding-invitation',
            'wedding-invitation',
            'wedding-rsvp',
        ] as $slug) {
            $this->get('/'.$slug)
                ->assertOk()
                ->assertInertia(fn ($page) => $page
                    ->component('seo/landing')
                    ->has('page.body_more')
                    ->has('page.related')
                    ->has('page.sample_href')
                    ->where('seo.canonical', url('/'.$slug)));
        }

        $this->get('/designs/wedding')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('marketing/event-gallery')
                ->has('sampleHref'));

        $this->get('/indian-wedding-invitation')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('page.sample_href'));
    }

    public function test_homepage_payload_includes_live_sample_links(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('welcome')
                ->has('home.samples'));
    }
}
