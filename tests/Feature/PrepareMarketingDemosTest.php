<?php

namespace Tests\Feature;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use App\Services\HostDigestService;
use App\Support\MarketingDemos;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PrepareMarketingDemosTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_events_that_look_like_templates_are_never_touched(): void
    {
        $user = User::factory()->create();
        $customers = collect([
            ['the-glasshouse-romance-wedding-5', 'The Glasshouse Romance · Wedding'],
            ['invidora-sample-wedding', 'The Smiths'],
            ['fintech-futures-corporate-event', 'Fintech Futures · Corporate Event'],
        ])->map(function (array $row) use ($user): Wedding {
            $wedding = Wedding::factory()->published()->create([
                'user_id' => $user->id,
                'slug' => $row[0],
                'title' => $row[1],
                'invitation_mode' => 'link',
                'starts_on' => '2026-09-12',
                'site_billing_status' => 'trial',
                'site_trial_ends_at' => now()->addDays(5),
            ]);
            $wedding->hosts()->delete();
            $wedding->hosts()->create(['name' => 'Real Customer', 'role' => 'bride', 'sort_order' => 1]);
            $wedding->setting()->update(['details' => [
                'marketing_demo' => MarketingDemos::WEDDING_IN.':forged',
                'contact' => '+91 98400 00000',
            ]]);

            return $wedding->fresh();
        });
        $before = $customers->map(fn (Wedding $w) => $w->getAttributes())->all();

        $this->artisan('marketing:prepare-demos')->assertSuccessful();

        $this->assertEquals($before, $customers->map(fn (Wedding $w) => $w->fresh()->getAttributes())->all());
        foreach ($customers as $customer) {
            $customer->refresh()->load(['hosts', 'setting']);
            $this->assertSame('Real Customer', $customer->hosts->first()->name);
            $this->assertSame('+91 98400 00000', $customer->setting->details['contact']);
            $this->assertFalse(MarketingDemos::isDemo($customer));
        }

        $this->assertSame('invidora-sample-wedding-2', MarketingDemos::all()->get(MarketingDemos::WEDDING_IN)->slug);
    }

    public function test_command_creates_complete_demos_and_is_idempotent(): void
    {
        $this->travelTo('2026-12-29');

        $this->artisan('marketing:prepare-demos')->assertSuccessful();
        $first = MarketingDemos::all();
        $eventIds = $first->get(MarketingDemos::WEDDING_IN)->events->pluck('id')->all();

        $this->artisan('marketing:prepare-demos')->assertSuccessful();
        $demos = MarketingDemos::all();

        $this->assertCount(3, $demos);
        $this->assertSame(3, Wedding::query()->count());
        $this->assertSame(1, User::query()->count());
        $this->assertEquals($eventIds, $demos->get(MarketingDemos::WEDDING_IN)->events->pluck('id')->all());

        foreach ($demos as $key => $demo) {
            $details = $demo->setting->details;
            $this->assertSame(WeddingStatus::Published, $demo->status);
            $this->assertTrue($demo->isGuestAccessible());
            $this->assertSame($first->get($key)->starts_on->toDateString(), $demo->starts_on->toDateString());
            $this->assertTrue($demo->starts_on->greaterThan(now()->addDays(80)));
            $this->assertTrue(now()->lt($details['rsvp_deadline']));
            $this->assertSame('', $details['contact']);
            $this->assertStringNotContainsString('Evergreen', $details['ceremony_json']);

            $this->get('/invite/'.$demo->slug)
                ->assertOk()
                ->assertInertia(fn ($page) => $page
                    ->component('public/wedding')
                    ->where('seo.robots', 'noindex, follow')
                    ->where('wedding.site_billing.features.remove_branding', false)
                    ->where('galleryDesign.sample.event_name', $details['event_name'])
                    ->where('galleryDesign.sample.contact', null));
        }

        $this->assertSame(0, app(HostDigestService::class)->digestForUser(MarketingDemos::owner(), now()->subDay())['total']);
    }

    public function test_dates_roll_forward_as_the_event_approaches(): void
    {
        $this->travelTo('2026-12-29');
        $this->artisan('marketing:prepare-demos')->assertSuccessful();
        $original = MarketingDemos::all()->get(MarketingDemos::WEDDING_IN)->starts_on;

        $this->travelTo($original->copy()->subDays(20));
        $this->artisan('marketing:prepare-demos')->assertSuccessful();

        $demo = MarketingDemos::all()->get(MarketingDemos::WEDDING_IN);
        $this->assertTrue($demo->starts_on->greaterThan(now()->addDays(80)));
        $this->assertSame('invidora-sample-wedding', $demo->slug);
        $this->assertSame(0, (int) $demo->starts_on->dayOfWeek);
    }

    public function test_demo_replies_are_acknowledged_without_being_stored(): void
    {
        $this->artisan('marketing:prepare-demos')->assertSuccessful();
        Notification::fake();
        $demo = MarketingDemos::all()->get(MarketingDemos::WEDDING_IN);
        $wishes = $demo->guestbookEntries()->count();

        $this->post('/invite/'.$demo->slug.'/rsvp', [
            'guest_name' => 'Priya',
            'email' => 'priya@example.com',
            'status' => 'attending',
            'guest_count' => 2,
        ])->assertRedirect()->assertSessionHas('rsvp_thank_you.guest_name', 'Priya');

        $this->post('/invite/'.$demo->slug.'/guestbook', ['name' => 'Priya', 'message' => 'Hello'])
            ->assertRedirect()->assertSessionHasNoErrors();

        $this->assertSame(0, $demo->rsvps()->count());
        $this->assertSame(0, $demo->guests()->count());
        $this->assertSame($wishes, $demo->guestbookEntries()->count());
        Notification::assertNothingSent();
    }
}
