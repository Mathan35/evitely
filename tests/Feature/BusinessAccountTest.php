<?php

namespace Tests\Feature;

use App\Enums\WeddingStatus;
use App\Models\BusinessCustomer;
use App\Models\BusinessProfile;
use App\Models\User;
use App\Models\Wedding;
use App\Notifications\BusinessLoginInvite;
use App\Services\Billing\BillingService;
use App\Services\Billing\SiteBillingService;
use App\Services\Business\BusinessAccountService;
use App\Services\Business\BusinessCreditService;
use App\Services\Business\BusinessEntitlementService;
use App\Services\Growth\CouponCampaignService;
use App\Services\Growth\CouponService;
use App\Services\WeddingPublishingService;
use App\Services\WeddingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class BusinessAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_business_signup_creates_pending_profile_and_blocks_publish(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Studio Owner',
            'email' => 'studio@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'account_type' => 'business',
            'business_name' => 'North Studio',
        ])->assertRedirect();

        $user = User::query()->where('email', 'studio@example.com')->first();
        $this->assertNotNull($user);
        $this->assertTrue($user->isBusiness());
        $this->assertSame(BusinessProfile::STATUS_PENDING, $user->businessProfile?->status);

        $customer = BusinessCustomer::query()->create([
            'user_id' => $user->id,
            'name' => 'Asha Client',
        ]);
        $wedding = Wedding::factory()->create([
            'user_id' => $user->id,
            'business_customer_id' => $customer->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);

        $this->actingAs($user)
            ->post(route('weddings.publish', $wedding))
            ->assertRedirect();

        $wedding->refresh();
        $this->assertSame(WeddingStatus::Draft, $wedding->status);
        $this->assertNull($wedding->site_trial_started_at);
        $this->assertFalse(app(SiteBillingService::class)->state($wedding)->trialAvailable);
    }

    public function test_business_gallery_start_skips_individual_trial_welcome(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Gallery Owner',
            'email' => 'gallery-biz@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'account_type' => 'business',
            'business_name' => 'Gallery Studio',
        ])->assertRedirect();

        $user = User::query()->where('email', 'gallery-biz@example.com')->first();
        $this->assertNotNull($user);
        $customer = BusinessCustomer::query()->create([
            'user_id' => $user->id,
            'name' => 'Gallery Client',
        ]);

        $this->actingAs($user)
            ->get('/events/create?event_type=wedding&invitation_mode=link&gallery_template=wedding-link-glasshouse&theme=classic&business_customer_id='.$customer->id)
            ->assertRedirect();

        $this->assertFalse((bool) session('trial_welcome'));
        $wedding = Wedding::query()->where('user_id', $user->id)->latest('id')->first();
        $this->assertNotNull($wedding);
        $this->assertSame($customer->id, (int) $wedding->business_customer_id);

        $this->actingAs($user)
            ->get(route('billing.edit'))
            ->assertRedirect(route('business.billing'));
    }

    public function test_approved_business_publish_uses_slot_and_skips_individual_trial(): void
    {
        [$user, $admin] = $this->approvedBusiness();
        $wedding = $this->businessSite($user);

        app(WeddingPublishingService::class)->publish($wedding);
        $wedding->refresh();

        $this->assertSame(WeddingStatus::Published, $wedding->status);
        $this->assertSame('paid', $wedding->site_billing_status);
        $this->assertNull($wedding->site_trial_started_at);
        $this->assertNotNull($wedding->site_pack_ends_at);
        $this->assertSame(4, app(BusinessEntitlementService::class)->remainingPublishes($user));

        $individual = User::factory()->create(['plan' => 'free']);
        $site = Wedding::factory()->create([
            'user_id' => $individual->id,
            'invitation_mode' => 'link',
            'site_billing_status' => 'draft_ready',
        ]);
        app(WeddingPublishingService::class)->publish($site);
        $this->assertSame('trial', $site->fresh()->site_billing_status);
        $this->assertTrue(app(SiteBillingService::class)->accountTrialUsage($individual)['available'] === false);
        unset($admin);
    }

    public function test_card_publish_does_not_consume_a_business_slot(): void
    {
        [$user] = $this->approvedBusiness();
        $before = app(BusinessEntitlementService::class)->remainingPublishes($user);
        $card = Wedding::factory()->create([
            'user_id' => $user->id,
            'business_customer_id' => $user->businessCustomers()->value('id'),
            'invitation_mode' => 'card',
            'status' => WeddingStatus::Draft,
        ]);

        app(WeddingPublishingService::class)->publish($card);

        $this->assertSame(WeddingStatus::Published, $card->fresh()->status);
        $this->assertSame($before, app(BusinessEntitlementService::class)->remainingPublishes($user));
    }

    public function test_event_count_coupon_sets_live_days_and_lifecycle_expires_the_site(): void
    {
        [$user, $admin] = $this->approvedBusiness('business_starter');
        $campaign = app(CouponCampaignService::class)->create([
            'title' => 'Two free sites',
            'code' => 'BIZTWO',
            'discount_type' => 'percent',
            'grant_type' => 'event_count',
            'audience' => 'business',
            'event_count' => 2,
            'live_days' => 10,
            'max_claims' => 5,
            'notify' => false,
            'ends_at' => now()->addDays(20),
        ], $admin);

        app(CouponCampaignService::class)->claimByCode($user, $campaign->code);
        $wedding = $this->businessSite($user);
        app(WeddingPublishingService::class)->publish($wedding);
        $wedding->refresh();

        $this->assertSame('paid', $wedding->site_billing_status);
        $this->assertTrue($wedding->site_pack_ends_at->between(now()->addDays(9), now()->addDays(11)));

        $wedding->forceFill(['site_pack_ends_at' => now()->subMinute()])->save();
        app(SiteBillingService::class)->markExpiredIfNeeded();
        $this->assertSame('expired', $wedding->fresh()->site_billing_status);
        $this->assertFalse($wedding->fresh()->isGuestAccessible());
    }

    public function test_wrong_audience_coupon_is_rejected(): void
    {
        $admin = User::factory()->create();
        $campaign = app(CouponCampaignService::class)->create([
            'title' => 'Business only',
            'code' => 'BIZONLY',
            'discount_type' => 'percent',
            'grant_type' => 'event_count',
            'event_count' => 1,
            'live_days' => 15,
            'max_claims' => 5,
            'notify' => false,
            'ends_at' => now()->addDay(),
        ], $admin);

        $individual = User::factory()->create();
        $this->expectException(ValidationException::class);
        app(CouponCampaignService::class)->claimByCode($individual, $campaign->code);
    }

    public function test_amount_coupon_discounts_only_the_site_price(): void
    {
        [$user, $admin] = $this->approvedBusiness('business_starter');
        app(CouponCampaignService::class)->create([
            'title' => 'Hundred off',
            'code' => 'BIZAMT',
            'discount_type' => 'amount',
            'amount_off_minor' => 5000,
            'audience' => 'business',
            'grant_type' => 'discount',
            'max_claims' => 5,
            'notify' => false,
            'ends_at' => now()->addDay(),
        ], $admin);
        app(CouponCampaignService::class)->claimByCode($user, 'BIZAMT');

        $priced = app(CouponService::class)->priceWithOptionalCoupon(
            $user,
            17900,
            53900,
            true,
            true,
            'inr',
        );

        $this->assertSame(12900, $priced['site_amount_minor']);
        $this->assertSame(36000, $priced['credits_amount_minor']);
        $this->assertSame(48900, $priced['amount_minor']);
    }

    public function test_plan_coupon_assigns_plan_until_end_date(): void
    {
        $user = User::factory()->create(['account_type' => 'business']);
        BusinessProfile::query()->create([
            'user_id' => $user->id,
            'business_name' => 'Pending Studio',
            'status' => BusinessProfile::STATUS_PENDING,
        ]);
        $admin = User::factory()->create();
        $ends = now()->addDays(12);
        app(CouponCampaignService::class)->create([
            'title' => 'Studio month',
            'code' => 'BIZPLAN',
            'discount_type' => 'percent',
            'grant_type' => 'plan',
            'plan_key' => 'business_studio',
            'live_days' => 20,
            'max_claims' => 3,
            'notify' => false,
            'ends_at' => $ends,
        ], $admin);

        app(CouponCampaignService::class)->claimByCode($user->fresh(), 'BIZPLAN');
        $profile = $user->fresh()->businessProfile;
        $this->assertTrue($profile->isApproved());
        $this->assertSame('business_studio', $profile->plan_key);
        $this->assertNotNull($profile->plan_ends_at);
    }

    public function test_credit_allocation_and_reclaim(): void
    {
        [$user] = $this->approvedBusiness();
        app(BillingService::class)->grantCredits($user, 40);
        $wedding = $this->businessSite($user);
        app(WeddingPublishingService::class)->publish($wedding->fresh());
        $wedding->refresh();

        $credits = app(BusinessCreditService::class);
        $credits->allocate($user->fresh(), $wedding, 15);
        $this->assertSame(25, (int) $user->fresh()->message_credits);
        $this->assertSame(15, $credits->remainingFor($wedding));
        $this->assertTrue($credits->consume($wedding, 4));
        $this->assertFalse(app(BillingService::class)->consumeCreditsForEvent($user->fresh(), $wedding, 20));

        $wedding->forceFill(['live_paused_at' => now()])->save();
        $returned = $credits->reclaim($user->fresh(), $wedding->fresh());
        $this->assertSame(11, $returned);
        $this->assertSame(36, (int) $user->fresh()->message_credits);
    }

    public function test_customer_from_another_business_cannot_be_attached(): void
    {
        [$user] = $this->approvedBusiness();
        [$other] = $this->approvedBusiness('business_starter', 'other-studio@example.com');
        $foreign = BusinessCustomer::query()->create([
            'user_id' => $other->id,
            'name' => 'Other client',
        ]);

        $this->expectException(ValidationException::class);
        app(WeddingService::class)->create($user->id, [
            'title' => 'Stolen client event',
            'invitation_mode' => 'link',
            'event_type' => 'wedding',
            'business_customer_id' => $foreign->id,
        ]);
    }

    public function test_admin_created_business_can_set_password_from_shared_link(): void
    {
        $admin = User::factory()->create(['email' => 'owner-admin@example.com']);
        config(['platform.admin_emails' => ['owner-admin@example.com']]);

        $this->actingAs($admin)
            ->post(route('admin.businesses.store'), [
                'name' => 'Meera',
                'email' => 'meera-studio@example.com',
                'business_name' => 'Meera Studio',
                'plan_key' => 'business_starter',
                'approve' => true,
            ])
            ->assertRedirect();

        $user = User::query()->where('email', 'meera-studio@example.com')->first();
        $this->assertNotNull($user);
        $token = Password::broker()->createToken($user);

        $this->post(route('logout'));
        $this->post(route('password.update'), [
            'token' => $token,
            'email' => $user->email,
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertSessionHasNoErrors()->assertRedirect(route('login'));

        $this->post(route('login.store'), [
            'email' => 'meera-studio@example.com',
            'password' => 'password',
        ])->assertRedirect();
        $this->assertAuthenticatedAs($user->fresh());
    }

    public function test_admin_can_choose_whether_to_send_login_on_create(): void
    {
        Notification::fake();

        $admin = User::factory()->create(['email' => 'owner-admin@example.com']);
        config(['platform.admin_emails' => ['owner-admin@example.com']]);

        $this->actingAs($admin)
            ->post(route('admin.businesses.store'), [
                'name' => 'Silent Owner',
                'email' => 'silent-studio@example.com',
                'business_name' => 'Silent Studio',
                'plan_key' => 'business_starter',
                'approve' => true,
                'send_login' => false,
            ])
            ->assertRedirect();

        $silent = User::query()->where('email', 'silent-studio@example.com')->first();
        $this->assertNotNull($silent);
        Notification::assertNotSentTo($silent, BusinessLoginInvite::class);

        $this->actingAs($admin)
            ->post(route('admin.businesses.store'), [
                'name' => 'Mailed Owner',
                'email' => 'mailed-studio@example.com',
                'business_name' => 'Mailed Studio',
                'plan_key' => 'business_starter',
                'approve' => true,
                'send_login' => true,
            ])
            ->assertRedirect();

        $mailed = User::query()->where('email', 'mailed-studio@example.com')->first();
        $this->assertNotNull($mailed);
        Notification::assertSentTo($mailed, BusinessLoginInvite::class);

        $this->actingAs($admin)
            ->post(route('admin.businesses.send-login', $mailed->businessProfile))
            ->assertRedirect();

        Notification::assertSentToTimes($mailed, BusinessLoginInvite::class, 2);

        $this->actingAs($admin)
            ->get(route('admin.businesses.index'))
            ->assertOk();
    }

    public function test_admin_business_create_rejects_duplicate_email(): void
    {
        $admin = User::factory()->create(['email' => 'owner-admin@example.com']);
        config(['platform.admin_emails' => ['owner-admin@example.com']]);

        $this->actingAs($admin)
            ->post(route('admin.businesses.store'), [
                'name' => 'First Owner',
                'email' => 'duplicate-business@example.com',
                'business_name' => 'First Studio',
                'plan_key' => 'business_starter',
                'approve' => true,
                'send_login' => false,
            ])
            ->assertRedirect();

        $this->actingAs($admin)
            ->post(route('admin.businesses.store'), [
                'name' => 'Second Owner',
                'email' => 'duplicate-business@example.com',
                'business_name' => 'Second Studio',
                'plan_key' => 'business_starter',
                'approve' => true,
                'send_login' => false,
            ])
            ->assertSessionHasErrors('email');

        $this->assertSame(1, User::query()->where('email', 'duplicate-business@example.com')->count());
    }

    public function test_pending_business_cannot_checkout_individual_pack(): void
    {
        $this->post(route('register.store'), [
            'name' => 'Pending Owner',
            'email' => 'pending-biz@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'account_type' => 'business',
            'business_name' => 'Pending Co',
        ]);
        $user = User::query()->where('email', 'pending-biz@example.com')->first();
        $wedding = $this->businessSite($user);

        $this->actingAs($user)
            ->postJson(route('weddings.billing.checkout.site-pack', $wedding), [
                'sku' => 'site_15',
            ])
            ->assertStatus(422);
    }

    public function test_individual_trial_and_wallet_spend_stay_unchanged(): void
    {
        $user = User::factory()->create(['plan' => 'free', 'message_credits' => 3]);
        $wedding = Wedding::factory()->create([
            'user_id' => $user->id,
            'invitation_mode' => 'link',
            'site_billing_status' => 'draft_ready',
        ]);
        app(WeddingPublishingService::class)->publish($wedding);
        $this->assertSame('trial', $wedding->fresh()->site_billing_status);

        $billing = app(BillingService::class);
        $this->assertTrue($billing->consumeCreditsForEvent($user, $wedding->fresh(), 1));
        $this->assertSame(2, (int) $user->fresh()->message_credits);
    }

    /**
     * @return array{0: User, 1: User}
     */
    private function approvedBusiness(string $plan = 'business_studio', string $email = 'biz@example.com'): array
    {
        $admin = User::factory()->create();
        $user = app(BusinessAccountService::class)->register([
            'name' => 'Biz Owner',
            'email' => $email,
            'password' => 'password',
            'business_name' => 'Biz Studio',
        ]);
        app(BusinessAccountService::class)->approve($user->businessProfile, $admin, $plan);
        BusinessCustomer::query()->create([
            'user_id' => $user->id,
            'name' => 'Client One',
        ]);

        return [$user->fresh(['businessProfile', 'businessCustomers']), $admin];
    }

    private function businessSite(User $user): Wedding
    {
        return Wedding::factory()->create([
            'user_id' => $user->id,
            'business_customer_id' => $user->businessCustomers()->value('id')
                ?? BusinessCustomer::query()->create(['user_id' => $user->id, 'name' => 'Client'])->id,
            'invitation_mode' => 'link',
            'status' => WeddingStatus::Draft,
            'site_billing_status' => 'draft_ready',
        ]);
    }
}
