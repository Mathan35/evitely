import { Link } from '@inertiajs/react';
import { MarketingSeoHead, type MarketingSeoPayload } from '@/components/marketing/marketing-seo-head';
import { SiteFrame } from '@/components/marketing/site-frame';

export default function Contact({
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
                    <h1 className="mt-3 font-serif text-4xl tracking-tight text-[#1c1712] sm:text-5xl">Contact {appName}</h1>
                    <p className="mt-6 text-[15px] leading-7 text-[#2b241c]">
                        We read every message and usually reply within one business day.
                    </p>

                    <ul className="mt-8 space-y-4">
                        {contact.email ? (
                            <li className="rounded-2xl border border-[#e4d9c8] bg-white/70 p-5">
                                <p className="text-[11px] tracking-[0.2em] text-[#8a7d6e] uppercase">Email</p>
                                <a
                                    href={`mailto:${contact.email}`}
                                    className="mt-1 block font-serif text-xl text-[#1c1712] underline underline-offset-2"
                                >
                                    {contact.email}
                                </a>
                            </li>
                        ) : null}
                        {contact.phone ? (
                            <li className="rounded-2xl border border-[#e4d9c8] bg-white/70 p-5">
                                <p className="text-[11px] tracking-[0.2em] text-[#8a7d6e] uppercase">Phone</p>
                                <a
                                    href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                                    className="mt-1 block font-serif text-xl text-[#1c1712] underline underline-offset-2"
                                >
                                    {contact.phone}
                                </a>
                            </li>
                        ) : null}
                        <li className="rounded-2xl border border-[#e4d9c8] bg-white/70 p-5">
                            <p className="text-[11px] tracking-[0.2em] text-[#8a7d6e] uppercase">Support form</p>
                            <p className="mt-1 text-sm leading-6 text-[#5e554c]">
                                Report a bug, ask about billing or send feedback.
                            </p>
                            <Link href="/support" className="mt-2 inline-block font-serif text-xl text-[#1c1712] underline underline-offset-2">
                                Open the support form
                            </Link>
                        </li>
                    </ul>

                    <p className="mt-12 text-sm text-[#5e554c]">
                        Learn more{' '}
                        <Link href="/about" className="underline underline-offset-2">
                            about {appName}
                        </Link>
                        , or read our{' '}
                        <Link href="/terms" className="underline underline-offset-2">
                            Terms
                        </Link>{' '}
                        and{' '}
                        <Link href="/privacy" className="underline underline-offset-2">
                            Privacy Policy
                        </Link>
                        .
                    </p>
                </main>
            </SiteFrame>
        </>
    );
}
