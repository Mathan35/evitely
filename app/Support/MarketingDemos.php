<?php

namespace App\Support;

use App\Enums\WeddingStatus;
use App\Models\User;
use App\Models\Wedding;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Registry of the dedicated live demo invites shown on marketing pages.
 *
 * Trust comes only from an HMAC marker bound to the event id. Slugs and titles
 * are never used, because customer events are named after their templates.
 */
class MarketingDemos
{
    public const WEDDING_IN = 'wedding-in';

    public const WEDDING_INTL = 'wedding-intl';

    public const CORPORATE = 'corporate';

    public const KEYS = [self::WEDDING_IN, self::WEDDING_INTL, self::CORPORATE];

    public const OWNER_DOMAIN = 'demos.invidora.invalid';

    public static function owner(): ?User
    {
        return self::candidates()->first()?->user;
    }

    public static function ensureOwner(): User
    {
        $owner = self::owner();
        if ($owner !== null) {
            return $owner;
        }

        $owner = new User;
        $owner->forceFill([
            'name' => 'Invidora Sample Studio',
            'email' => 'studio-'.Str::lower(Str::random(12)).'@'.self::OWNER_DOMAIN,
            'password' => Str::password(40),
            'email_verified_at' => now(),
        ])->save();

        return $owner;
    }

    public static function marker(Wedding $demo, string $key): string
    {
        return $key.':'.self::sign($demo, $key);
    }

    public static function keyFor(Wedding $wedding): ?string
    {
        $wedding->loadMissing('setting');
        $details = is_array($wedding->setting?->details) ? $wedding->setting->details : [];
        $marker = $details['marketing_demo'] ?? null;

        if (! is_string($marker) || ! str_contains($marker, ':')) {
            return null;
        }

        $key = Str::before($marker, ':');

        return in_array($key, self::KEYS, true) && hash_equals(self::marker($wedding, $key), $marker)
            ? $key
            : null;
    }

    public static function isDemo(Wedding $wedding): bool
    {
        return self::keyFor($wedding) !== null;
    }

    /**
     * Every signed demo, keyed by role.
     *
     * @return Collection<string, Wedding>
     */
    public static function all(bool $publishedOnly = false): Collection
    {
        return self::candidates($publishedOnly)
            ->mapWithKeys(fn (Wedding $demo): array => [(string) self::keyFor($demo) => $demo]);
    }

    /** Saturday at least $minDays ahead, anchored to a stable 13-week grid. */
    public static function upcomingDate(int $minDays = 90, int $weekday = CarbonImmutable::SATURDAY): CarbonImmutable
    {
        $anchor = CarbonImmutable::parse('2027-01-02', 'UTC')->startOfDay();
        $earliest = CarbonImmutable::now('UTC')->startOfDay()->addDays($minDays);
        $cycles = (int) ceil(max(0, $anchor->diffInDays($earliest, false)) / 91);
        $date = $anchor->addDays($cycles * 91);

        return $date->subDays((CarbonImmutable::SATURDAY - $weekday + 7) % 7);
    }

    /**
     * @return Collection<int, Wedding>
     */
    private static function candidates(bool $publishedOnly = false): Collection
    {
        return Wedding::query()
            ->whereHas('user', fn ($query) => $query->where('email', 'like', '%@'.self::OWNER_DOMAIN))
            ->when($publishedOnly, fn ($query) => $query
                ->where('status', WeddingStatus::Published)
                ->whereIn('invitation_mode', ['link', 'both']))
            ->with(['user', 'eventType', 'setting', 'hosts', 'events'])
            ->orderByDesc('id')
            ->get()
            ->filter(fn (Wedding $wedding): bool => self::isDemo($wedding))
            ->values();
    }

    private static function sign(Wedding $demo, string $key): string
    {
        return substr(hash_hmac('sha256', 'marketing-demo|'.$demo->id.'|'.$key, (string) config('app.key')), 0, 32);
    }
}
