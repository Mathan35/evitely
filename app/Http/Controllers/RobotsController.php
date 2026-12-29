<?php

namespace App\Http\Controllers;

use App\Support\MarketingSeo;
use Illuminate\Http\Response;

class RobotsController extends Controller
{
    public function __invoke(): Response
    {
        $sitemap = MarketingSeo::absoluteUrl('/sitemap.xml');

        $body = implode("\n", [
            'User-agent: *',
            'Content-Signal: '.config('seo.content_signal'),
            'Allow: /',
            'Disallow: /admin',
            'Disallow: /settings',
            'Disallow: /dashboard',
            'Disallow: /events',
            'Disallow: /guests',
            'Disallow: /analytics',
            'Disallow: /billing',
            'Disallow: /user',
            '',
            "Sitemap: {$sitemap}",
            '',
        ]);

        return response($body, 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
