<?php

namespace Tests\Feature;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use App\Support\InviteHost;
use App\Support\MarketingSeo;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class CanonicalHostTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.url' => 'http://invidora.test',
            'wedding.invite_root_domain' => 'invidora.test',
            'wedding.invite_subdomains_enabled' => true,
        ]);
    }

    public function test_www_redirects_to_apex_and_keeps_path_and_query(): void
    {
        $this->get('http://www.invidora.test/designs?utm_source=instagram')
            ->assertRedirect('http://invidora.test/designs?utm_source=instagram');
    }

    public function test_apex_host_is_not_redirected(): void
    {
        $this->get('http://invidora.test/')
            ->assertOk();
    }

    public function test_invite_subdomain_is_not_redirected_to_apex(): void
    {
        $user = User::factory()->create();
        Wedding::factory()->create([
            'user_id' => $user->id,
            'slug' => 'emma-and-alex',
            'status' => WeddingStatus::Published,
        ]);

        $this->get('http://emma-and-alex.invidora.test/')
            ->assertOk();
    }

    public function test_production_seo_urls_stay_on_app_url_even_when_request_host_differs(): void
    {
        $this->app['env'] = 'production';
        config(['app.url' => 'https://invidora.com']);
        URL::forceScheme('https');
        URL::forceRootUrl('https://invidora.com');

        $this->assertSame('https://invidora.com', MarketingSeo::canonical('/'));
        $this->assertSame('https://invidora.com/indian-wedding-invitation', MarketingSeo::canonical('/indian-wedding-invitation'));
        $this->assertSame('https://invidora.com/sitemap.xml', MarketingSeo::absoluteUrl('/sitemap.xml'));

        $locs = collect(MarketingSeo::sitemapEntries())->pluck('loc');
        $this->assertTrue($locs->every(fn (string $loc): bool => str_starts_with($loc, 'https://invidora.com')));
        $this->assertFalse($locs->contains(fn (string $loc): bool => str_contains($loc, 'www.invidora.com')));
    }

    public function test_invite_share_url_still_uses_the_event_subdomain_when_root_is_forced(): void
    {
        URL::forceRootUrl('http://invidora.test');

        $url = rtrim(InviteHost::publicUrl('priya-arun'), '/');

        $this->assertSame('http://priya-arun.invidora.test', $url);
        $this->assertStringNotContainsString('://invidora.test', $url);
    }
}
