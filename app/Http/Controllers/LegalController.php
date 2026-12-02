<?php

namespace App\Http\Controllers;

use App\Support\MarketingSeo;
use Inertia\Inertia;
use Inertia\Response;

class LegalController extends Controller
{
    /**
     * "Last updated" date per policy; also used as <lastmod> in the sitemap.
     *
     * @var array<string, string>
     */
    public const UPDATED = [
        'privacy' => '2026-11-21',
        'terms' => '2026-11-21',
        'cookies' => '2026-11-21',
        'refund' => '2026-11-27',
        'cancellation' => '2026-11-27',
    ];

    public function privacy(): Response
    {
        return $this->policy('privacy', 'Privacy Policy', '/privacy');
    }

    public function terms(): Response
    {
        return $this->policy('terms', 'Terms of Service', '/terms');
    }

    public function cookies(): Response
    {
        return $this->policy('cookies', 'Cookie Policy', '/cookies');
    }

    public function refund(): Response
    {
        return $this->policy('refund', 'Refund Policy', '/refund');
    }

    public function cancellation(): Response
    {
        return $this->policy('cancellation', 'Cancellation Policy', '/cancellation');
    }

    private function policy(string $key, string $name, string $path): Response
    {
        return Inertia::render('legal/'.$key, [
            'appName' => config('app.name', 'Invidora'),
            'updatedAt' => self::UPDATED[$key],
            'seo' => MarketingSeo::legal($name, $path),
        ]);
    }
}
