<?php

namespace Tests\Feature;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use App\Support\HomeMarketing;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class HomeSampleTrustTest extends TestCase
{
    use RefreshDatabase;

    public function test_homepage_prefers_the_dedicated_future_wedding_sample(): void
    {
        Cache::flush();

        $user = User::factory()->create();

        Wedding::factory()->published()->create([
            'user_id' => $user->id,
            'slug' => 'latest-customer-wedding',
            'title' => 'Latest Customer Wedding',
            'invitation_mode' => 'both',
            'starts_on' => '2027-08-01',
            'published_at' => now(),
            'site_billing_status' => 'paid',
            'site_pack_ends_at' => now()->addYear(),
        ]);

        Wedding::factory()->published()->create([
            'user_id' => $user->id,
            'slug' => 'the-glasshouse-romance-wedding-5',
            'title' => 'Emma & Alexander',
            'invitation_mode' => 'link',
            'starts_on' => '2027-11-20',
            'published_at' => now()->subDay(),
            'site_billing_status' => 'paid',
            'site_pack_ends_at' => now()->addYear(),
        ]);

        $samples = HomeMarketing::samples();

        $this->assertSame('/invite/the-glasshouse-romance-wedding-5', $samples[0]['href'] ?? null);
        $this->assertSame('Emma & Alexander', $samples[0]['title'] ?? null);
    }

    public function test_past_dated_published_invites_are_not_used_as_homepage_samples(): void
    {
        Cache::flush();

        $user = User::factory()->create();

        Wedding::factory()->published()->create([
            'user_id' => $user->id,
            'slug' => 'past-glasshouse',
            'title' => 'Past Glasshouse',
            'invitation_mode' => 'link',
            'starts_on' => now()->subMonth()->toDateString(),
            'published_at' => now(),
            'site_billing_status' => 'paid',
            'site_pack_ends_at' => now()->addYear(),
        ]);

        $samples = HomeMarketing::samples();
        $hrefs = collect($samples)->pluck('href');

        $this->assertFalse($hrefs->contains('/invite/past-glasshouse'));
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
