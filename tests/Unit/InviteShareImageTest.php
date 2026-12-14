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

    public function test_maps_mobile_stock_hero_to_wide_link_art(): void
    {
        $wedding = Wedding::factory()->create([
            'cover_image' => null,
            'invitation_mode' => 'link',
        ]);

        WeddingSetting::query()->updateOrCreate(
            ['event_id' => $wedding->id],
            [
                'details' => [
                    'hero_image' => '/images/gallery/previews/wedding/estate-hero-mobile.jpg',
                    'gallery_template' => 'wedding-link-estate',
                ],
            ],
        );

        $wedding->load('setting');

        $path = InviteShareImage::path($wedding);
        $meta = InviteShareImage::meta($wedding);

        $this->assertSame('/images/gallery/wedding/link-estate.jpg', $path);
        $this->assertNotNull($meta);
        $this->assertGreaterThan($meta['height'], $meta['width']);
        $this->assertStringContainsString('link-estate.jpg', $meta['url']);
        $this->assertStringContainsString('v=share3', $meta['url']);
    }

    public function test_falls_back_to_gallery_link_landscape_when_uploads_missing(): void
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

        $this->assertSame('/images/gallery/wedding/link-golden-hour.jpg', $path);
    }

    public function test_skips_portrait_when_landscape_template_exists(): void
    {
        $wedding = Wedding::factory()->create([
            'cover_image' => null,
            'invitation_mode' => 'link',
        ]);

        WeddingSetting::query()->updateOrCreate(
            ['event_id' => $wedding->id],
            [
                'details' => [
                    'hero_image' => '/images/gallery/previews/wedding/glasshouse-hero-mobile.jpg',
                    'gallery_template' => 'wedding-link-glasshouse',
                ],
            ],
        );

        $wedding->load('setting');

        $path = InviteShareImage::path($wedding);

        $this->assertSame('/images/gallery/wedding/link-glasshouse.jpg', $path);
        $this->assertStringNotContainsString('hero-mobile', (string) $path);
    }
}
