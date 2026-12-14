<?php

namespace Tests\Unit;

use App\Models\Wedding;
use App\Models\WeddingSetting;
use App\Support\InviteShareImage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InviteShareImageTest extends TestCase
{
    use RefreshDatabase;

    public function test_prefers_hero_image_over_cover(): void
    {
        $wedding = Wedding::factory()->create([
            'cover_image' => 'weddings/cover.jpg',
        ]);

        WeddingSetting::query()->updateOrCreate(
            ['event_id' => $wedding->id],
            [
                'details' => [
                    'hero_image' => '/images/gallery/previews/wedding/estate-hero-desktop.jpg',
                    'gallery_template' => 'wedding-link-glasshouse',
                ],
            ],
        );

        $wedding->load('setting');

        $url = InviteShareImage::absoluteUrl($wedding);

        $this->assertNotNull($url);
        $this->assertStringContainsString('estate-hero-desktop.jpg', (string) $url);
        $this->assertStringStartsWith('http', (string) $url);
    }

    public function test_falls_back_to_gallery_template_hero_when_uploads_missing(): void
    {
        $wedding = Wedding::factory()->create([
            'cover_image' => null,
            'invitation_mode' => 'link',
        ]);

        WeddingSetting::query()->updateOrCreate(
            ['event_id' => $wedding->id],
            [
                'details' => [
                    'gallery_template' => 'wedding-link-golden-hour',
                ],
            ],
        );

        $wedding->load('setting');

        $path = InviteShareImage::path($wedding);

        $this->assertSame('/images/gallery/previews/wedding/golden-hour-hero-desktop.jpg', $path);
    }
}
