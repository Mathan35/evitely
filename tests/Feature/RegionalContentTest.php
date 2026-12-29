<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Wedding;
use App\Support\DesignGallery;
use App\Support\InvitationCopy;
use App\Support\SampleNames;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class RegionalContentTest extends TestCase
{
    use RefreshDatabase;

    private const US = ['CF-IPCountry' => 'US'];

    private const INDIA = ['CF-IPCountry' => 'IN'];

    public function test_switcher_saves_the_choice_and_returns_to_the_same_page(): void
    {
        $this->from('/designs/wedding?tab=cards&audience=in')
            ->post('/region', ['audience' => 'intl'])
            ->assertStatus(303)
            ->assertRedirect('/designs/wedding?tab=cards')
            ->assertCookie('marketing_audience', 'intl');

        $this->withCookie('marketing_audience', 'intl')
            ->get('/designs/wedding', self::INDIA)
            ->assertInertia(fn ($page) => $page
                ->where('marketingAudience.region', 'intl')
                ->where('marketingAudience.choice', 'intl'));
    }

    public function test_automatic_removes_the_choice(): void
    {
        $this->from('/')->post('/region', ['audience' => 'auto'])->assertCookieExpired('marketing_audience');
    }

    public function test_switcher_rejects_bad_input_and_other_sites(): void
    {
        $this->from('/')->post('/region', ['audience' => 'mars'])->assertSessionHasErrors('audience');

        $this->withHeader('referer', 'https://evil.example/phish')
            ->post('/region', ['audience' => 'in'])
            ->assertRedirect('/');
    }

    public function test_homepage_shows_dollar_hints_only_outside_india(): void
    {
        $prices = fn ($response) => collect($response->viewData('page')['props']['home']['pricing'])
            ->flatMap(fn (array $plan): array => $plan['day_packs'] ?? []);

        $us = $prices($this->get('/', self::US)->assertOk());
        $india = $prices($this->get('/', self::INDIA)->assertOk());

        $this->assertNotEmpty($us);
        $this->assertSame($india->pluck('price')->all(), $us->pluck('price')->all());
        $this->assertTrue($us->every(fn (array $pack): bool => str_starts_with((string) $pack['price_hint'], 'about $')));
        $this->assertTrue($india->every(fn (array $pack): bool => ($pack['price_hint'] ?? null) === null));
    }

    public function test_search_details_are_the_same_in_both_versions(): void
    {
        foreach (['/', '/designs', '/designs/wedding', '/designs/birthday'] as $path) {
            $seo = fn (array $headers) => $this->get($path, $headers)->assertOk()->viewData('page')['props']['seo'] ?? null;

            $this->assertNotNull($seo(self::US), $path);
            $this->assertSame($seo(self::INDIA), $seo(self::US), $path);
        }
    }

    public function test_custom_quote_stays_in_rupees_for_visitors_abroad(): void
    {
        $user = User::factory()->create();
        $wedding = Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'site_billing_status' => 'draft_ready',
        ]);

        $quote = fn (array $headers) => $this->actingAs($user)
            ->postJson(route('weddings.billing.quote', $wedding), [
                'starts_on' => now()->addDay()->toDateString(),
                'ends_on' => now()->addDays(30)->toDateString(),
            ], $headers)
            ->assertOk()
            ->json('quote');

        $us = $quote(self::US);

        $this->assertSame($quote(self::INDIA), $us);
        $this->assertSame('inr', strtolower((string) $us['currency']));
        $this->assertStringContainsString('₹', $us['price_label']);
    }

    /** @return array<string, array{string}> */
    public static function occasions(): array
    {
        return collect(['wedding', 'birthday', 'corporate', 'baby-shower', 'party', 'graduation', 'bridal-shower', 'housewarming', 'custom'])
            ->mapWithKeys(fn (string $slug): array => [$slug => [$slug]])
            ->all();
    }

    #[DataProvider('occasions')]
    public function test_each_occasion_uses_only_its_own_region_names(string $slug): void
    {
        foreach ([true, false] as $indian) {
            $sample = json_encode(InvitationCopy::forGallery($slug, $indian), JSON_UNESCAPED_UNICODE);

            foreach ($this->names(! $indian) as $name) {
                $this->assertDoesNotMatchRegularExpression('/\b'.preg_quote($name, '/').'\b/', $sample, "{$slug}: {$name}");
            }
        }

        $this->get('/designs/'.$slug, self::US)->assertOk()
            ->assertInertia(fn ($page) => $page->where('marketingAudience.region', 'intl'));
        $this->get('/designs/'.$slug, self::INDIA)->assertOk()
            ->assertInertia(fn ($page) => $page->where('marketingAudience.region', 'in'));
    }

    #[DataProvider('occasions')]
    public function test_a_real_invitation_never_shows_sample_people(string $slug): void
    {
        $occasion = DesignGallery::occasion($slug);
        $user = User::factory()->create(['name' => 'Zed Host']);

        $this->actingAs($user)->post(route('weddings.store'), [
            'title' => 'Zed Event',
            'event_type' => $occasion['event_type'] ?? $slug,
            'invitation_mode' => 'card',
            'host_name' => 'Zed',
        ])->assertRedirect();

        $copy = json_encode(InvitationCopy::fromWedding(Wedding::query()->latest('id')->firstOrFail()), JSON_UNESCAPED_UNICODE);

        foreach ([...$this->names(true), ...$this->names(false)] as $name) {
            $this->assertDoesNotMatchRegularExpression('/\b'.preg_quote($name, '/').'\b/', $copy, "{$slug}: {$name}");
        }
    }

    public function test_regional_pictures_exist_at_the_same_size(): void
    {
        $source = (string) file_get_contents(resource_path('js/lib/regional-images.ts'));
        preg_match_all("/'(\/images\/[^']+)\.jpg': '(in|intl|neither)'/", $source, $found, PREG_SET_ORDER);

        $this->assertNotEmpty($found);

        foreach ($found as [, $path, $original]) {
            foreach (array_diff(['in', 'intl'], [$original]) as $region) {
                $file = public_path("{$path}-{$region}.jpg");
                $this->assertFileExists($file);
                $this->assertSame(
                    array_slice((array) getimagesize(public_path($path.'.jpg')), 0, 2),
                    array_slice((array) getimagesize($file), 0, 2),
                );
            }
        }
    }

    public function test_admin_country_check_is_admin_only(): void
    {
        $this->get('/admin/visitor-country')->assertRedirect();
        $this->assertContains(
            $this->actingAs(User::factory()->create())->get('/admin/visitor-country')->status(),
            [302, 403, 404],
        );
    }

    /** @return list<string> */
    private function names(bool $indian): array
    {
        return array_values(array_unique([
            ...array_values(SampleNames::couple($indian ? 'in' : 'us')),
            ...array_values(SampleNames::people($indian)),
        ]));
    }
}
