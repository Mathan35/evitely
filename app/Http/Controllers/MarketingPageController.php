<?php

namespace App\Http\Controllers;

use App\Support\MarketingSeo;
use App\Support\SiteIdentity;
use Inertia\Inertia;
use Inertia\Response;

class MarketingPageController extends Controller
{
    public function about(): Response
    {
        $name = SiteIdentity::name();

        return Inertia::render('marketing/about', [
            'appName' => $name,
            'contact' => SiteIdentity::contact(),
            'seo' => MarketingSeo::page(
                "About {$name}",
                "{$name} builds digital invitation cards and guest websites for weddings, birthdays, baby showers and more — with RSVP, schedule, maps and WhatsApp-ready sharing.",
                '/about',
                null,
                null,
                'website',
                'index, follow',
                false,
                "About {$name}",
            ),
        ]);
    }

    public function contact(): Response
    {
        $name = SiteIdentity::name();

        return Inertia::render('marketing/contact', [
            'appName' => $name,
            'contact' => SiteIdentity::contact(),
            'seo' => MarketingSeo::page(
                "Contact {$name}",
                "Contact the {$name} team for help with invitations, billing or partnerships. Email us or use the support form — we reply within one business day.",
                '/contact',
                null,
                null,
                'website',
                'index, follow',
                false,
                "Contact {$name}",
            ),
        ]);
    }
}
