<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\GeoCountry;
use App\Support\MarketingAudience;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** Shows what the site detects for the admin's own connection. Nothing is stored. */
class VisitorCountryController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $audience = MarketingAudience::detect($request);
        $file = (string) config('geoip.database');
        $exists = is_file($file);

        return Inertia::render('admin/visitor-country/index', [
            'check' => [
                'ip' => $request->ip(),
                'remote_addr' => $request->server('REMOTE_ADDR'),
                'forwarded_for' => $request->header('X-Forwarded-For'),
                // Looked up even while the feature is off, so it can be checked before launch.
                'file_country' => GeoCountry::lookup((string) $request->ip()),
                'used_country' => $audience['country'],
                'source' => $audience['source'],
                'choice' => $audience['choice'],
                'region' => $audience['region'],
                'language' => $request->header('Accept-Language'),
                'enabled' => (bool) config('geoip.enabled'),
                'file_updated_at' => $exists ? date('Y-m-d H:i', (int) filemtime($file)).' UTC' : null,
            ],
        ]);
    }
}
