import { Link } from '@inertiajs/react';
import { MarketingSeoHead, type MarketingSeoPayload } from '@/components/marketing/marketing-seo-head';
import { SiteFrame } from '@/components/marketing/site-frame';

const highlights: Array<[string, string]> = [
    ['Cards that feel like an unboxing', 'Animated envelopes, wax seals and liners — free for every event, forever.'],
    ['Guest websites for the full story', 'Countdown, schedule, venue maps, RSVP, playlists and a photo wall on one link.'],
    ['Made for sharing', 'WhatsApp-ready links, personal guest links and reminders so nobody misses the day.'],
    ['Every celebration', 'Weddings, birthdays, baby showers, graduations, housewarmings, corporate events and more.'],
];

export default function About({
    appName,
    contact,
    seo,
}: {
    appName: string;
    contact: { email: string | null; phone: string | null };
    seo?: MarketingSeoPayload;
}) {
    return (
        <>
            {seo ? <MarketingSeoHead seo={seo} /> : null}
            <SiteFrame>
                <main className="mx-auto w-full max-w-3xl px-4 py-14">
                    <p className="text-[11px] tracking-[0.2em] text-[#8a7d6e] uppercase">{appName}</p>
                    <h1 className="mt-3 font-serif text-4xl tracking-tight text-[#1c1712] sm:text-5xl">About {appName}</h1>
                    <p className="mt-6 text-[15px] leading-7 text-[#2b241c]">
                        {appName} helps hosts design beautiful digital invitations — animated cards and complete guest
                        websites — and share them in seconds. We started with weddings and grew to cover every
                        celebration where people want to gather, RSVP and remember the day together.
                    </p>

                    <h2 className="mt-10 font-serif text-2xl tracking-tight text-[#1c1712]">What we offer</h2>
                    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                        {highlights.map(([title, body]) => (
                            <li key={title} className="rounded-2xl border border-[#e4d9c8] bg-white/70 p-5">
                                <h3 className="font-serif text-lg text-[#1c1712]">{title}</h3>
                                <p className="mt-2 text-sm leading-6 text-[#5e554c]">{body}</p>
                            </li>
                        ))}
                    </ul>

                    <h2 className="mt-10 font-serif text-2xl tracking-tight text-[#1c1712]">Pricing in one line</h2>
                    <p className="mt-3 text-[15px] leading-7 text-[#2b241c]">
                        Invitation cards are free. Guest websites include a free trial, and paid day packs keep a site
                        live for as long as you need.
                    </p>

                    <h2 className="mt-10 font-serif text-2xl tracking-tight text-[#1c1712]">Get in touch</h2>
                    <p className="mt-3 text-[15px] leading-7 text-[#2b241c]">
                        Questions, feedback or partnership ideas? Visit our{' '}
                        <Link href="/contact" className="underline underline-offset-2">
                            contact page
                        </Link>
                        {contact.email ? (
                            <>
                                {' '}
                                or email{' '}
                                <a href={`mailto:${contact.email}`} className="underline underline-offset-2">
                                    {contact.email}
                                </a>
                            </>
                        ) : null}
                        .
                    </p>

                    <p className="mt-12 text-sm text-[#5e554c]">
                        See also{' '}
                        <Link href="/terms" className="underline underline-offset-2">
                            Terms
                        </Link>
                        ,{' '}
                        <Link href="/privacy" className="underline underline-offset-2">
                            Privacy
                        </Link>
                        ,{' '}
                        <Link href="/refund" className="underline underline-offset-2">
                            Refunds
                        </Link>{' '}
                        and{' '}
                        <Link href="/support" className="underline underline-offset-2">
                            Support
                        </Link>
                        .
                    </p>
                </main>
            </SiteFrame>
        </>
    );
}
