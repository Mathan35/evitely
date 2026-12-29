<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Wedding;
use App\Support\HomeMarketing;
use App\Support\MarketingDemos;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class HomeSampleTrustTest extends TestCase
{
    use RefreshDatabase;

    private function customerWedding(): Wedding
    {
        return Wedding::factory()->published()->create([
            'user_id' => User::factory()->create()->id,
            'slug' => 'the-glasshouse-romance-wedding-5',
            'title' => 'The Glasshouse Romance · Wedding',
            'invitation_mode' => 'link',
            'starts_on' => now()->addMonths(4)->toDateString(),
            'published_at' => now()->addMinute(),
            'site_billing_status' => 'paid',
            'site_pack_ends_at' => now()->addYear(),
        ]);
    }

    public function test_customer_sites_are_never_featured_as_samples(): void
    {
        Cache::flush();
        $this->customerWedding();

        $hrefs = collect(HomeMarketing::samples())->pluck('href');

        $this->assertNotEmpty($hrefs);
        $this->assertTrue($hrefs->every(fn (string $href): bool => str_starts_with($href, '/designs/')));
    }

    public function test_homepage_and_landers_link_to_matching_demos(): void
    {
        Cache::flush();
        $this->customerWedding();
        HomeMarketing::payload(['region' => 'in', 'prefers_indian' => true]);
        $this->artisan('marketing:prepare-demos')->assertSuccessful();

        $this->get('/?audience=in')->assertInertia(fn ($page) => $page
            ->where('home.samples.0.href', '/invite/invidora-sample-wedding')
            ->where('home.samples.0.title', 'Karthik & Meera')
            ->where('home.samples.1.href', '/invite/invidora-sample-summit'));

        $this->get('/?audience=intl')->assertInertia(fn ($page) => $page
            ->where('home.samples.0.href', '/invite/invidora-sample-estate-wedding'));

        $this->get('/indian-wedding-invitation?audience=intl')->assertInertia(fn ($page) => $page
            ->where('page.sample_href', '/invite/invidora-sample-wedding'));

        $this->get('/corporate-invitation')->assertInertia(fn ($page) => $page
            ->where('page.sample_href', '/invite/invidora-sample-summit'));

        $this->get('/birthday-invitation')->assertInertia(fn ($page) => $page
            ->where('page.sample_href', '/designs/birthday?tab=links'));
    }

    public function test_past_dated_demos_are_not_used_as_homepage_samples(): void
    {
        $this->artisan('marketing:prepare-demos')->assertSuccessful();
        Cache::flush();

        MarketingDemos::all()->each(fn (Wedding $demo) => $demo->forceFill([
            'starts_on' => now()->subMonth()->toDateString(),
        ])->save());

        $hrefs = collect(HomeMarketing::samples())->pluck('href');

        $this->assertTrue($hrefs->every(fn (string $href): bool => str_starts_with($href, '/designs/')));
    }

    public function test_catalog_card_sample_has_a_future_date(): void
    {
        $this->travelTo('2026-12-29');

        $card = collect(HomeMarketing::samples())->firstWhere('eyebrow', 'Sample wedding card');

        $this->assertStringContainsString('2027', $card['card']['sample']['date_label']);
        $this->assertStringContainsString('2027', $card['card']['sample']['rsvp_line']);
    }

    public function test_homepage_quotes_do_not_use_unverified_host_names(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('welcome'));

        $this->get('/')
            ->assertDontSee('Sam Morrison', false)
            ->assertDontSee('Elena Takan', false);
    }
}
