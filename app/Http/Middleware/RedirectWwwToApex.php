<?php

namespace App\Http\Middleware;

use App\Support\InviteHost;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RedirectWwwToApex
{
    public function handle(Request $request, Closure $next): Response
    {
        $host = strtolower($request->getHost());

        if (! str_starts_with($host, 'www.')) {
            return $next($request);
        }

        $apex = substr($host, 4);
        $appHost = strtolower((string) parse_url((string) config('app.url'), PHP_URL_HOST));
        $root = InviteHost::rootDomain();

        if ($apex === '' || ($apex !== $appHost && $apex !== $root)) {
            return $next($request);
        }

        $targetHost = $appHost !== '' ? $appHost : $apex;
        $scheme = parse_url((string) config('app.url'), PHP_URL_SCHEME);
        $scheme = is_string($scheme) && $scheme !== '' ? $scheme : $request->getScheme();

        if (! app()->environment(['local', 'testing'])) {
            $scheme = 'https';
        }

        return redirect()->away($scheme.'://'.$targetHost.$request->getRequestUri(), 301);
    }
}
