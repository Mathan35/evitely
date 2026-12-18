<?php

namespace Tests\Unit;

use App\Support\MarketingAudience;
use Illuminate\Http\Request;
use Tests\TestCase;

class MarketingAudienceTest extends TestCase
{
    public function test_cloudflare_us_country_prefers_international_samples(): void
    {
        $request = Request::create('/', 'GET', [], [], [], [
            'HTTP_CF_IPCOUNTRY' => 'US',
        ]);

        $audience = MarketingAudience::detect($request);

        $this->assertSame('intl', $audience['region']);
        $this->assertFalse($audience['prefers_indian']);
        $this->assertSame('Emma', $audience['couple']['bride']);
        $this->assertSame('Alexander', $audience['couple']['groom']);
        $this->assertSame(
            ['estate', 'glasshouse', 'golden-hour', 'eucalyptus', 'fairytale', 'black-tie'],
            $audience['featured_wedding_styles'],
        );
        $this->assertSame('geo', $audience['source']);
    }

    public function test_india_country_prefers_indian_samples(): void
    {
        $request = Request::create('/', 'GET', [], [], [], [
            'HTTP_CF_IPCOUNTRY' => 'IN',
        ]);

        $audience = MarketingAudience::detect($request);

        $this->assertSame('in', $audience['region']);
        $this->assertTrue($audience['prefers_indian']);
        $this->assertSame('Ananya', $audience['couple']['bride']);
        $this->assertSame(
            ['glasshouse', 'estate', 'eucalyptus', 'golden-hour', 'black-tie', 'fairytale'],
            $audience['featured_wedding_styles'],
        );
    }

    public function test_accept_language_en_us_without_geo_is_international(): void
    {
        $request = Request::create('/', 'GET', [], [], [], [
            'HTTP_ACCEPT_LANGUAGE' => 'en-US,en;q=0.9',
        ]);

        $audience = MarketingAudience::detect($request);

        $this->assertSame('intl', $audience['region']);
        $this->assertFalse($audience['prefers_indian']);
        $this->assertSame('language', $audience['source']);
    }

    public function test_audience_query_override(): void
    {
        $request = Request::create('/?audience=intl', 'GET', [], [], [], [
            'HTTP_CF_IPCOUNTRY' => 'IN',
        ]);

        $audience = MarketingAudience::detect($request);

        $this->assertSame('intl', $audience['region']);
        $this->assertSame('override', $audience['source']);
    }

    public function test_zigzag_interleaves_string_styles(): void
    {
        $this->assertSame(
            ['glasshouse', 'estate', 'eucalyptus', 'golden-hour'],
            MarketingAudience::zigzag(['glasshouse', 'eucalyptus'], ['estate', 'golden-hour']),
        );
    }

    public function test_zigzag_interleaves_hero_rows_without_array_to_string_crash(): void
    {
        $fresh = [
            ['id' => 'hero-estate', 'label' => 'Estate', 'src' => '/estate.jpg', 'event_id' => null],
        ];
        $existing = [
            ['id' => 'hero-tropical', 'label' => 'Tropical', 'src' => '/tropical.jpg', 'event_id' => null],
            ['id' => 'hero-castle', 'label' => 'Castle', 'src' => '/castle.jpg', 'event_id' => null],
        ];

        $this->assertSame(
            ['hero-estate', 'hero-tropical', 'hero-castle'],
            array_column(MarketingAudience::zigzag($fresh, $existing), 'id'),
        );
    }
}
