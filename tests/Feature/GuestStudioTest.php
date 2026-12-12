<?php

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use App\Services\GuestStudioService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('lets guests open customize and land in the editor without login', function () {
    $response = $this->get('/events/create?'.http_build_query([
        'event_type' => 'wedding',
        'invitation_mode' => 'link',
        'gallery_template' => 'wedding-link-glasshouse',
        'theme' => 'classic',
    ]));

    $response->assertRedirect();
    $location = $response->headers->get('Location');
    expect($location)->toMatch('#/events/\d+/edit#');

    $wedding = Wedding::query()->latest('id')->first();
    expect($wedding)->not->toBeNull()
        ->and($wedding->user_id)->toBeNull()
        ->and($wedding->status)->toBe(WeddingStatus::Draft)
        ->and($wedding->guest_claim_token)->not->toBeNull();

    $this->get('/events/'.$wedding->id.'/edit')->assertOk();
});

it('forbids strangers from opening another guest draft or owned event editor', function () {
    $owner = User::factory()->create();
    $owned = Wedding::factory()->create(['user_id' => $owner->id]);

    $this->get('/events/'.$owned->id.'/edit')->assertForbidden();

    $guestDraft = Wedding::factory()->create([
        'user_id' => null,
        'guest_claim_token' => hash('sha256', 'secret-token'),
        'guest_expires_at' => now()->addDay(),
        'status' => WeddingStatus::Draft,
    ]);

    $this->get('/events/'.$guestDraft->id.'/edit')->assertForbidden();
});

it('requires login to save and claims the draft with plan checks for existing users', function () {
    $this->get('/events/create?'.http_build_query([
        'event_type' => 'wedding',
        'invitation_mode' => 'link',
        'gallery_template' => 'wedding-link-glasshouse',
        'theme' => 'classic',
    ]))->assertRedirect();

    $wedding = Wedding::query()->latest('id')->first();
    expect($wedding)->not->toBeNull();

    $this->put('/events/'.$wedding->id, [
        'title' => 'Updated title',
        'bride_name' => 'Asha',
        'groom_name' => 'Rohan',
        'theme' => 'classic',
        'style' => 'indian',
        'language' => 'en',
        'timezone' => 'Asia/Kolkata',
        'invitation_mode' => 'link',
        'details' => ['editor_saved' => '1'],
    ])->assertRedirect(); // auth middleware → login

    $user = User::factory()->create();

    $this->actingAs($user)
        ->put('/events/'.$wedding->id, [
            'title' => 'Updated title',
            'bride_name' => 'Asha',
            'groom_name' => 'Rohan',
            'theme' => 'classic',
            'style' => 'indian',
            'language' => 'en',
            'timezone' => 'Asia/Kolkata',
            'invitation_mode' => 'link',
            'details' => ['editor_saved' => '1'],
        ])
        ->assertRedirect();

    $wedding->refresh();
    expect($wedding->user_id)->toBe($user->id)
        ->and($wedding->guest_claim_token)->toBeNull();
});

it('lets existing free users save a guest draft but blocks publish when trial was already used', function () {
    $user = User::factory()->create(['plan' => 'free']);
    $existing = Wedding::factory()->create([
        'user_id' => $user->id,
        'invitation_mode' => 'link',
        'site_billing_status' => 'trial',
        'site_trial_started_at' => now()->subDays(5),
        'site_trial_ends_at' => now()->addDays(25),
        'status' => WeddingStatus::Published,
        'published_at' => now()->subDay(),
    ]);
    $existing->setting()->update([
        'details' => array_merge(
            is_array($existing->setting?->details) ? $existing->setting->details : [],
            ['editor_saved' => '1'],
        ),
    ]);

    $this->get('/events/create?'.http_build_query([
        'event_type' => 'wedding',
        'invitation_mode' => 'link',
        'gallery_template' => 'wedding-link-glasshouse',
        'theme' => 'classic',
    ]))->assertRedirect();

    $draft = Wedding::query()->whereNull('user_id')->latest('id')->first();
    expect($draft)->not->toBeNull();

    $this->actingAs($user)
        ->put('/events/'.$draft->id, [
            'title' => 'Second site',
            'bride_name' => 'Asha',
            'groom_name' => 'Rohan',
            'theme' => 'classic',
            'style' => 'indian',
            'language' => 'en',
            'timezone' => 'Asia/Kolkata',
            'invitation_mode' => 'link',
            'details' => ['editor_saved' => '1'],
        ])
        ->assertRedirect();

    $draft->refresh();
    expect($draft->user_id)->toBe($user->id);

    $this->actingAs($user)
        ->post('/events/'.$draft->id.'/publish')
        ->assertRedirect();

    expect($draft->fresh()->status)->not->toBe(WeddingStatus::Published);
});

it('does not allow claim without the browser session token', function () {
    $user = User::factory()->create();
    $draft = Wedding::factory()->create([
        'user_id' => null,
        'guest_claim_token' => hash('sha256', 'other-session'),
        'guest_expires_at' => now()->addDay(),
        'status' => WeddingStatus::Draft,
    ]);

    $this->actingAs($user)
        ->put('/events/'.$draft->id, [
            'title' => 'Hijack',
            'bride_name' => 'Asha',
            'groom_name' => 'Rohan',
            'theme' => 'classic',
            'style' => 'indian',
            'language' => 'en',
            'timezone' => 'Asia/Kolkata',
            'invitation_mode' => 'link',
            'details' => ['editor_saved' => '1'],
        ])
        ->assertForbidden();

    expect($draft->fresh()->user_id)->toBeNull();
});

it('expires guest studio access after guest_expires_at', function () {
    $token = 'expired-token';
    $draft = Wedding::factory()->create([
        'user_id' => null,
        'guest_claim_token' => hash('sha256', $token),
        'guest_expires_at' => now()->subHour(),
        'status' => WeddingStatus::Draft,
    ]);

    session([GuestStudioService::SESSION_KEY => [
        'wedding_id' => $draft->id,
        'token' => $token,
    ]]);

    $this->get('/events/'.$draft->id.'/edit')->assertForbidden();
});
