<?php

namespace Tests\Feature;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrepareMarketingDemosTest extends TestCase
{
    use RefreshDatabase;

    public function test_command_repairs_a_published_glasshouse_sample(): void
    {
        $user = User::factory()->create();
        $wedding = Wedding::factory()->published()->create([
            'user_id' => $user->id,
            'slug' => 'the-glasshouse-romance-wedding-5',
            'title' => 'The Glasshouse Romance · Wedding',
            'invitation_mode' => 'link',
            'starts_on' => '2026-09-12',
            'venue_name' => 'The Glasshouse Pavilion',
        ]);
        $wedding->hosts()->delete();
        $wedding->hosts()->createMany([
            ['name' => 'Alexander', 'role' => 'bride', 'sort_order' => 1],
            ['name' => 'Emma', 'role' => 'groom', 'sort_order' => 2],
        ]);
        $wedding->setting()->update([
            'details' => [
                'contact' => '+1 (555) 014-2218',
                'event_line' => 'Saturday, June 20, 2026',
                'ceremony_address' => "742 Evergreen Terrace\nVancouver, BC, Canada",
                'ceremony_json' => json_encode([
                    'name' => 'The Glass Pavilion',
                    'address' => "742 Evergreen Terrace\nVancouver, BC, Canada",
                    'image' => '/images/keep-ceremony.jpg',
                ]),
                'reception_json' => json_encode([
                    'name' => 'The Garden Room',
                    'address' => "742 Evergreen Terrace\nVancouver, BC, Canada",
                ]),
            ],
            'seo' => [
                'title' => 'The Glasshouse Romance · Wedding',
                'description' => 'Placeholder sample',
            ],
        ]);

        $this->artisan('marketing:prepare-demos')->assertSuccessful();

        $wedding->refresh()->load(['hosts', 'setting']);

        $this->assertSame(WeddingStatus::Published, $wedding->status);
        $this->assertTrue($wedding->isGuestAccessible());
        $this->assertSame('Emma & Alexander', $wedding->title);
        $this->assertSame('2027-11-20', $wedding->starts_on?->toDateString());
        $this->assertSame('Emma Hale', $wedding->hosts->firstWhere('role', 'bride')?->name);
        $this->assertSame('Alexander Quinn', $wedding->hosts->firstWhere('role', 'groom')?->name);
        $this->assertSame('', (string) ($wedding->setting?->details['contact'] ?? 'missing'));
        $this->assertStringNotContainsString('555', (string) ($wedding->setting?->details['contact'] ?? ''));
        $this->assertStringNotContainsString('Evergreen Terrace', (string) ($wedding->setting?->details['ceremony_address'] ?? ''));
        $this->assertStringNotContainsString('Evergreen Terrace', (string) ($wedding->setting?->details['ceremony_json'] ?? ''));
        $this->assertStringNotContainsString('Evergreen Terrace', (string) ($wedding->setting?->details['reception_json'] ?? ''));
        $this->assertStringContainsString('Barnsley House', (string) ($wedding->setting?->details['ceremony_json'] ?? ''));
        $this->assertStringContainsString('/images/keep-ceremony.jpg', (string) ($wedding->setting?->details['ceremony_json'] ?? ''));
        $this->assertSame('Emma & Alexander', $wedding->setting?->seo['title'] ?? null);
    }
}
