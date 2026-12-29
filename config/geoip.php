<?php

return [

    /*
    | Look up a visitor's country from their IP address, using a local file.
    | Off by default: turn on only after `php artisan geoip:update` has run and
    | /admin/visitor-country shows the visitor's own IP (not the CDN's).
    */
    'enabled' => (bool) env('GEOIP_ENABLED', false),

    'database' => env('GEOIP_DATABASE') ?: storage_path('app/geoip/country.mmdb'),

    /*
    | DB-IP IP to Country Lite (CC BY 4.0 — a visible credit link is required).
    | {month} becomes YYYY-MM.
    */
    'download_url' => env('GEOIP_DOWNLOAD_URL') ?: 'https://download.db-ip.com/free/dbip-country-lite-{month}.mmdb.gz',

];
