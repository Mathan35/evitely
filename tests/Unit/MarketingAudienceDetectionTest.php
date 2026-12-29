<?php

namespace Tests\Unit;

use App\Support\DialCode;
use App\Support\GeoCountry;
use App\Support\MarketingAudience;
use App\Support\PriceHint;
use App\Support\SampleDates;
use Illuminate\Http\Request;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class MarketingAudienceDetectionTest extends TestCase
{
    /**
     * @param  array<string, string>  $server
     * @param  array<string, string>  $cookies
     * @return array<string, mixed>
     */
    private function detect(string $uri = '/', array $server = [], array $cookies = []): array
    {
        return MarketingAudience::detect(Request::create($uri, 'GET', [], $cookies, [], [
            'HTTP_ACCEPT_LANGUAGE' => '',
            ...$server,
        ]));
    }

    public function test_query_beats_cookie_and_cookie_beats_country(): void
    {
        $us = ['HTTP_CF_IPCOUNTRY' => 'US'];

        $this->assertSame('intl', $this->detect('/', $us)['region']);
        $this->assertSame('in', $this->detect('/', $us, ['marketing_audience' => 'in'])['region']);
        $this->assertSame('intl', $this->detect('/?audience=intl', $us, ['marketing_audience' => 'in'])['region']);
    }

    public function test_country_beats_language(): void
    {
        $audience = $this->detect('/', ['HTTP_CF_IPCOUNTRY' => 'IN', 'HTTP_ACCEPT_LANGUAGE' => 'en-US,en;q=0.9']);

        $this->assertSame('in', $audience['region']);
    }

    /** @return array<string, array{string, string}> */
    public static function languages(): array
    {
        return [
            'nothing sent' => ['', 'in'],
            'plain English' => ['en', 'in'],
            'US English' => ['en-US,en;q=0.9', 'intl'],
            'British English' => ['en-GB,en;q=0.9', 'intl'],
            'French' => ['fr-FR,fr;q=0.9', 'intl'],
            'Indian English' => ['en-IN,en;q=0.9', 'in'],
            'US English with Hindi' => ['en-US,en;q=0.9,hi;q=0.8', 'in'],
            'Tamil' => ['ta-IN,ta;q=0.9', 'in'],
        ];
    }

    #[DataProvider('languages')]
    public function test_language_is_used_when_the_country_is_unknown(string $header, string $region): void
    {
        $this->assertSame($region, $this->detect('/', ['HTTP_ACCEPT_LANGUAGE' => $header])['region']);
    }

    public function test_a_bad_audience_value_is_ignored(): void
    {
        $this->assertSame('auto', $this->detect('/?audience=mars')['choice']);
        $this->assertSame('auto', $this->detect('/?audience[]=intl')['choice']);
    }

    public function test_only_india_is_shown_rupees_alone(): void
    {
        $this->assertNull($this->detect('/', ['HTTP_CF_IPCOUNTRY' => 'IN'])['fx_inr_per_usd']);

        foreach (['US', 'GB', 'AE', 'PK', 'BD', 'LK', 'NP'] as $country) {
            $this->assertNotNull($this->detect('/', ['HTTP_CF_IPCOUNTRY' => $country])['fx_inr_per_usd'], $country);
        }

        $this->assertTrue($this->detect('/', ['HTTP_CF_IPCOUNTRY' => 'PK'])['prefers_indian']);
    }

    public function test_date_style_follows_the_country(): void
    {
        $this->assertSame(SampleDates::STYLE_US, $this->detect('/', ['HTTP_CF_IPCOUNTRY' => 'US'])['date_style']);
        $this->assertSame(SampleDates::STYLE_INTL, $this->detect('/', ['HTTP_CF_IPCOUNTRY' => 'GB'])['date_style']);
        $this->assertGreaterThan(now()->toDateString(), $this->detect()['sample_dates']['default']['date']);
    }

    public function test_phone_code_follows_the_real_country_and_is_blank_when_unknown(): void
    {
        $this->assertSame('+44', $this->detect('/', ['HTTP_CF_IPCOUNTRY' => 'GB'])['phone_code']);
        $this->assertSame('+1', $this->detect('/?audience=in', ['HTTP_CF_IPCOUNTRY' => 'US'])['phone_code']);
        $this->assertSame('', $this->detect('/', ['HTTP_ACCEPT_LANGUAGE' => 'en-GB'])['phone_code']);
        $this->assertNull(DialCode::forCountry(null));
    }

    public function test_ip_lookup_never_fails_a_page(): void
    {
        config(['geoip.enabled' => true, 'geoip.database' => storage_path('app/no-such-file.mmdb')]);
        $this->assertNull(GeoCountry::lookup('8.8.8.8'));

        // Exists, but is not a GeoIP database.
        config(['geoip.database' => base_path('composer.json')]);
        $this->assertNull(GeoCountry::lookup('8.8.8.8'));
        $this->assertNull(GeoCountry::lookup('127.0.0.1'));
        $this->assertNull(GeoCountry::lookup('192.168.1.5'));
        $this->assertNull(GeoCountry::lookup('not an ip'));
    }

    public function test_dollar_estimates_are_rounded_sensibly(): void
    {
        config(['billing.display_fx_inr_per_usd' => 93.5]);

        $this->assertSame('about $1.10', PriceHint::usd(9900));
        $this->assertSame('about $0.53', PriceHint::usd(5000));
        $this->assertSame('about $27', PriceHint::usd(249900));
        $this->assertNull(PriceHint::usd(0));

        config(['billing.display_fx_inr_per_usd' => 0]);
        $this->assertNull(PriceHint::usd(9900));
    }
}
