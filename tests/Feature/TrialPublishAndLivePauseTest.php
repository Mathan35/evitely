<?php

namespace Tests\Feature;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use App\Services\Billing\SiteBillingService;
use App\Services\WeddingPublishingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TrialPublishAndLivePauseTest extends TestCase
{
    use RefreshDatabase;

    public function test_free_user_can_create_multiple_site_drafts(): void
    {
        $user = User::factory()->create(['plan' => 'free']);

        $this->assertTrue(app(\App\Services\Billing\BillingService::class)->canCreateEvent($user, 'link'));

        Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);
        Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);

        $this->assertTrue(app(\App\Services\Billing\BillingService::class)->canCreateEvent($user, 'link'));
    }

    public function test_only_one_trial_publish_per_account(): void
    {
        $user = User::factory()->create(['plan' => 'free']);
        $first = Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
            'title' => 'First Celebration',
        ]);
        $second = Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
            'title' => 'Second Celebration',
        ]);

        app(WeddingPublishingService::class)->publish($first);
        $first->refresh();
        $this->assertSame('trial', $first->site_billing_status);
        $this->assertNotNull($first->site_trial_started_at);

        $usage = app(SiteBillingService::class)->accountTrialUsage($user, $second);
        $this->assertFalse($usage['available']);
        $this->assertSame($first->id, $usage['used_on']['id'] ?? null);

        $this->actingAs($user)
            ->post(route('weddings.publish', $second))
            ->assertRedirect();

        $second->refresh();
        $this->assertSame(WeddingStatus::Draft, $second->status);
        $this->assertNotSame('trial', $second->site_billing_status);
    }

    public function test_owner_admin_can_create_and_publish_many_sites_without_paying(): void
    {
        config(['platform.admin_emails' => ['owner@example.com']]);

        $owner = User::factory()->create([
            'plan' => 'free',
            'email' => 'owner@example.com',
        ]);
        $first = Wedding::factory()->create([
            'user_id' => $owner->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);
        $second = Wedding::factory()->create([
            'user_id' => $owner->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);

        $billing = app(\App\Services\Billing\BillingService::class);
        $this->assertNull($billing->eventLimit($owner));
        $this->assertTrue($billing->canCreateEvent($owner, 'link'));

        $publishing = app(WeddingPublishingService::class);
        $publishing->publish($first);
        $publishing->publish($second);

        $first->refresh();
        $second->refresh();
        $this->assertSame(WeddingStatus::Published, $first->status);
        $this->assertSame(WeddingStatus::Published, $second->status);
        $this->assertSame('paid', $first->site_billing_status);
        $this->assertSame('owner', $first->site_pack_sku);
        $this->assertNull($first->site_trial_started_at);
        $this->assertSame('paid', $second->site_billing_status);
        $this->assertTrue(app(SiteBillingService::class)->state($second)->ownerUnlimited);
    }

    public function test_owner_admin_gets_full_pro_features_on_draft_sites(): void
    {
        config(['platform.admin_emails' => ['owner@example.com']]);

        $owner = User::factory()->create([
            'plan' => 'free',
            'email' => 'owner@example.com',
            'message_credits' => 0,
        ]);
        $draft = Wedding::factory()->create([
            'user_id' => $owner->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);

        $state = app(SiteBillingService::class)->state($draft);
        $billing = app(\App\Services\Billing\BillingService::class);

        $this->assertTrue($state->ownerUnlimited);
        $this->assertTrue($state->canUsePremium);
        $this->assertTrue($state->canAutomate);
        $this->assertTrue($state->canEdit);
        $this->assertTrue($state->hasPaidPack);
        $this->assertTrue($state->features['countdown_timer'] ?? false);
        $this->assertTrue($state->features['remove_branding'] ?? false);
        $this->assertTrue($state->features['seo'] ?? false);
        $this->assertTrue($state->features['seating'] ?? false);
        $this->assertTrue($state->features['automated_messaging'] ?? false);
        $this->assertTrue($billing->isPro($owner));
        $this->assertTrue($billing->canUseAutomatedMessaging($owner, $draft));

        $billing->assertHasCredits($owner, 50);
        $this->assertTrue($billing->consumeCredits($owner, 25));
        $this->assertSame(0, $billing->messageCredits($owner));
    }

    public function test_non_admin_draft_site_stays_on_trial_features(): void
    {
        $user = User::factory()->create(['plan' => 'free']);
        $draft = Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);

        $state = app(SiteBillingService::class)->state($draft);

        $this->assertFalse($state->ownerUnlimited);
        $this->assertFalse($state->canUsePremium);
        $this->assertFalse($state->canAutomate);
        $this->assertFalse($state->features['countdown_timer'] ?? true);
        $this->assertFalse($state->features['remove_branding'] ?? true);
        $this->assertFalse(app(\App\Services\Billing\BillingService::class)->isPro($user));
    }

    public function test_stop_live_hides_from_guests_without_unpublishing(): void
    {
        $user = User::factory()->create();
        $wedding = Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
            'slug' => 'pause-demo',
        ]);

        $publishing = app(WeddingPublishingService::class);
        $publishing->publish($wedding);
        $wedding->refresh();

        $this->assertTrue($wedding->isGuestAccessible());

        $this->actingAs($user)
            ->delete(route('weddings.unpublish', $wedding))
            ->assertRedirect();

        $wedding->refresh();
        $this->assertSame(WeddingStatus::Published, $wedding->status);
        $this->assertTrue($wedding->isLivePaused());
        $this->assertFalse($wedding->isGuestAccessible());
        $this->assertSame('trial', $wedding->site_billing_status);

        // Guests (logged out) see the paused notice — not a 404.
        auth()->logout();
        $this->get(route('weddings.public', $wedding->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('public/paused')
                ->where('slug', $wedding->slug));

        // Owner still sees the full invite while paused (studio preview).
        $this->actingAs($user)
            ->get(route('weddings.public', $wedding->slug))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('public/wedding'));

        $this->actingAs($user)
            ->post(route('weddings.publish', $wedding))
            ->assertRedirect();

        $wedding->refresh();
        $this->assertFalse($wedding->isLivePaused());
        $this->assertTrue($wedding->isGuestAccessible());
    }

    public function test_expired_trial_is_not_guest_accessible(): void
    {
        $wedding = Wedding::factory()->create([
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Published,
            'site_billing_status' => 'expired',
            'site_trial_started_at' => now()->subDays(40),
            'site_trial_ends_at' => now()->subDay(),
            'live_paused_at' => null,
        ]);

        $this->assertFalse($wedding->isGuestAccessible());
    }
}
