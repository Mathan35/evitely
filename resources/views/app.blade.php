@php
    $pageComponent = (string) ($page['component'] ?? '');
    $isAdminPage = str_starts_with($pageComponent, 'admin/');
    // Live guest invites already open with an intro — skip the festive boot loader.
    $isPublicLivePage = str_starts_with($pageComponent, 'public/');
    $requestHost = strtolower((string) request()->getHost());
    $isLocalAnalyticsHost =
        in_array($requestHost, ['localhost', '127.0.0.1', '::1'], true)
        || str_ends_with($requestHost, '.test')
        || str_ends_with($requestHost, '.local')
        || str_ends_with($requestHost, '.localhost');
    // Keep Google Analytics / GTM off for local + non-production traffic.
    $enableGoogleAnalytics = app()->isProduction() && ! $isLocalAnalyticsHost && ! $isAdminPage;

    // Server-rendered SEO: crawlers and AI agents read the raw HTML, so head tags,
    // JSON-LD, the h1 and core links must not depend on client-side hydration.
    $seo = (! $isAdminPage && is_array($page['props']['seo'] ?? null) && isset($page['props']['seo']['title']))
        ? $page['props']['seo']
        : null;
    $siteName = \App\Support\SiteIdentity::name();
    $siteEmail = \App\Support\SiteIdentity::email();
    $sitePhone = \App\Support\SiteIdentity::phone();
    $ldFlags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP;
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark', 'boot-skeleton-active' => ! $isAdminPage && ! $isPublicLivePage])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        @if ($isAdminPage)
            <meta name="robots" content="noindex, nofollow, noarchive">
        @endif

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? 'system' }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(0.965 0.014 88);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }

            .boot-wrap {
                box-sizing: border-box;
                width: 100%;
                max-width: 72rem;
                margin: 0 auto;
                padding: 1rem max(1rem, env(safe-area-inset-right)) 2rem max(1rem, env(safe-area-inset-left));
                overflow-x: hidden;
            }

            .boot-nav {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                min-width: 0;
                width: 100%;
                height: 3.5rem;
                overflow: hidden;
            }

            .boot-nav > * {
                min-width: 0;
            }

            .boot-bone {
                box-sizing: border-box;
                max-width: 100%;
                border-radius: 0.85rem;
                background: color-mix(in oklab, #8d6b3e 12%, transparent);
            }

            .boot-bone-dark {
                background: rgba(255, 255, 255, 0.12) !important;
            }

            /* Responsive helpers for first-paint skeletons */
            .boot-hide-sm { display: none !important; }
            .boot-only-sm { display: block !important; }
            .boot-grid-2 {
                display: grid;
                gap: 1rem;
                grid-template-columns: 1fr;
            }
            .boot-grid-hero {
                display: grid;
                gap: 1.5rem;
                grid-template-columns: 1fr;
                align-items: start;
            }
            .boot-grid-side {
                display: grid;
                gap: 1rem;
                grid-template-columns: 1fr;
            }
            .boot-editor-desktop { display: none !important; }
            .boot-editor-mobile { display: flex !important; }

            @media (min-width: 640px) {
                .boot-hide-sm { display: block !important; }
                .boot-only-sm { display: none !important; }
                .boot-grid-2 { grid-template-columns: 1fr 1fr; }
            }

            @media (min-width: 768px) {
                .boot-editor-desktop { display: grid !important; }
                .boot-editor-mobile { display: none !important; }
            }

            .boot-settings-nav {
                display: flex;
                flex-direction: row;
                gap: 0.5rem;
                padding: 0.5rem;
                border-radius: 1rem;
                background: color-mix(in oklab, white 80%, transparent);
                overflow-x: auto;
                -webkit-overflow-scrolling: touch;
            }

            @media (min-width: 1024px) {
                .boot-grid-hero { grid-template-columns: 1.15fr 0.85fr; gap: 2.5rem; }
                .boot-grid-side { grid-template-columns: minmax(0, 1fr) min(16rem, 32%); }
                .boot-grid-side-wide { grid-template-columns: 13rem minmax(0, 1fr); }
                .boot-grid-dash { grid-template-columns: 1.2fr 0.8fr; }
                .boot-auth-layout { grid-template-columns: 1.05fr 0.95fr !important; }
                .boot-auth-aside { display: block !important; }
                .boot-settings-nav {
                    flex-direction: column;
                    overflow: visible;
                }
            }

            @media (prefers-reduced-motion: no-preference) {
                .boot-bone {
                    background-image: linear-gradient(
                        105deg,
                        color-mix(in oklab, #8d6b3e 10%, transparent) 0%,
                        color-mix(in oklab, #8d6b3e 10%, transparent) 38%,
                        color-mix(in oklab, #8d6b3e 26%, white) 50%,
                        color-mix(in oklab, #8d6b3e 10%, transparent) 62%,
                        color-mix(in oklab, #8d6b3e 10%, transparent) 100%
                    );
                    background-size: 220% 100%;
                    animation: boot-shimmer 1.35s ease-in-out infinite;
                }

                .boot-bone-dark {
                    background-image: linear-gradient(
                        105deg,
                        rgba(255, 255, 255, 0.08) 0%,
                        rgba(255, 255, 255, 0.08) 38%,
                        rgba(255, 255, 255, 0.22) 50%,
                        rgba(255, 255, 255, 0.08) 62%,
                        rgba(255, 255, 255, 0.08) 100%
                    ) !important;
                }
            }

            @keyframes boot-shimmer {
                0% { background-position: 120% 0; }
                100% { background-position: -120% 0; }
            }
        </style>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
        <link rel="icon" type="image/png" sizes="512x512" href="/icons/icon-512.png">
        <link rel="manifest" href="/manifest.webmanifest">
        <meta name="theme-color" content="#241c16">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-title" content="Invidora">

        @if ($enableGoogleAnalytics)
            {{-- Google Tag Manager / Analytics (GTM-PVL2BSRM) — production only --}}
            <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PVL2BSRM"></script>
            <script>
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
            </script>
        @endif

        <link rel="alternate" type="text/markdown" href="{{ url('/llms.txt') }}" title="{{ $siteName }} agent guide (llms.txt)">
        <style>
            /* Visually hidden but still in the document for crawlers and agents. */
            #seo-static {
                position: absolute;
                width: 1px;
                height: 1px;
                margin: -1px;
                padding: 0;
                overflow: hidden;
                clip: rect(0, 0, 0, 0);
                clip-path: inset(50%);
                border: 0;
            }
        </style>

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            @if ($seo)
                <title>{{ $seo['title'] }}</title>
                <meta data-inertia="description" name="description" content="{{ $seo['description'] ?? '' }}">
                <meta data-inertia="robots" name="robots" content="{{ $seo['robots'] ?? 'index, follow' }}">
                <link data-inertia="canonical" rel="canonical" href="{{ $seo['canonical'] ?? url()->current() }}">

                <meta data-inertia="og:type" property="og:type" content="{{ $seo['type'] ?? 'website' }}">
                <meta data-inertia="og:site_name" property="og:site_name" content="{{ $siteName }}">
                <meta data-inertia="og:title" property="og:title" content="{{ $seo['title'] }}">
                <meta data-inertia="og:description" property="og:description" content="{{ $seo['description'] ?? '' }}">
                <meta data-inertia="og:url" property="og:url" content="{{ $seo['canonical'] ?? url()->current() }}">
                <meta data-inertia="og:image" property="og:image" content="{{ $seo['image'] ?? '' }}">
                @if (! empty($seo['image_width']))
                    <meta data-inertia="og:image:width" property="og:image:width" content="{{ $seo['image_width'] }}">
                @endif
                @if (! empty($seo['image_height']))
                    <meta data-inertia="og:image:height" property="og:image:height" content="{{ $seo['image_height'] }}">
                @endif

                <meta data-inertia="twitter:card" name="twitter:card" content="summary_large_image">
                <meta data-inertia="twitter:title" name="twitter:title" content="{{ $seo['title'] }}">
                <meta data-inertia="twitter:description" name="twitter:description" content="{{ $seo['description'] ?? '' }}">
                <meta data-inertia="twitter:image" name="twitter:image" content="{{ $seo['image'] ?? '' }}">

                @foreach (($seo['json_ld'] ?? []) as $ldIndex => $schema)
                    <script data-inertia="ld-json-{{ $ldIndex }}" type="application/ld+json">{!! json_encode($schema, $ldFlags) !!}</script>
                @endforeach
            @else
                <title>{{ $siteName }}</title>
            @endif
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        @if ($enableGoogleAnalytics)
            {{-- Google Tag Manager (noscript) — production only --}}
            <noscript>
                <iframe
                    src="https://www.googletagmanager.com/ns.html?id=GTM-PVL2BSRM"
                    height="0"
                    width="0"
                    style="display:none;visibility:hidden"
                    title="Google Tag Manager"
                ></iframe>
            </noscript>
        @endif
        @if ($seo)
            {{-- Crawler / agent-readable summary. Visually hidden, removed when React mounts. --}}
            <div id="seo-static" data-seo-static>
                <header>
                    <h1>{{ $seo['h1'] ?? $seo['title'] }}</h1>
                    <p>{{ $seo['description'] ?? '' }}</p>
                </header>
                <nav aria-label="Site">
                    <a href="{{ url('/') }}">{{ $siteName }} home</a>
                    <a href="{{ url('/designs') }}">Invitation designs</a>
                    @foreach (\App\Support\SiteIdentity::trustLinks() as $trustLink)
                        <a href="{{ url($trustLink['path']) }}">{{ $trustLink['label'] }}</a>
                    @endforeach
                </nav>
                @if (! empty($seo['faqs']))
                    <section aria-label="Frequently asked questions">
                        @foreach ($seo['faqs'] as $faq)
                            <h2>{{ $faq['q'] }}</h2>
                            <p>{{ $faq['a'] }}</p>
                        @endforeach
                    </section>
                @endif
                <address>
                    @if ($siteEmail)
                        <a href="mailto:{{ $siteEmail }}">{{ $siteEmail }}</a>
                    @endif
                    @if ($sitePhone)
                        <a href="tel:{{ preg_replace('/[^+\d]/', '', $sitePhone) }}">{{ $sitePhone }}</a>
                    @endif
                </address>
            </div>
        @endif
        @unless ($isAdminPage || $isPublicLivePage)
            {{-- Page-specific first paint — mirrors destination UI, removed when React mounts.
                 Live invites (public/*) skip this: InvitationIntro is the first impression. --}}
            @include('partials.boot-skeleton')
        @endunless
        <x-inertia::app />
    </body>
</html>
