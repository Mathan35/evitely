import { Head } from '@inertiajs/react';
import { useMemo } from 'react';
import '../../../css/editor-fonts.css';
import { ResponsiveCardCanvas } from '@/components/cards/responsive-card-canvas';
import { InvitationIntroGate, buildInvitationIntroContent } from '@/components/invitation/invitation-intro';
import { PlatformBrandBadge, shouldHidePlatformBrand } from '@/components/platform-brand-badge';
import { resolveIntroStyleId } from '@/lib/invitation-intro-styles';
import type { WeddingPage } from '@/types/wedding';

export default function PublicCard({ wedding }: { wedding: WeddingPage }) {
    const hidePlatformBrand = shouldHidePlatformBrand(wedding.site_billing);
    const card = wedding.card;
    const hosts = [wedding.groom_display_name || wedding.groom_name, wedding.bride_display_name || wedding.bride_name]
        .map((part) => (part || '').trim())
        .filter(Boolean)
        .join(' & ');
    const introStyle = resolveIntroStyleId(wedding.details?.intro_style);

    const introContent = useMemo(
        () => {
            const eventSlug = wedding.occasion || 'wedding';
            const eventTitle = eventSlug.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
            return buildInvitationIntroContent({
                eventSlug,
                eventTitle,
                hosts: hosts || wedding.headline || 'You are invited',
                paper: wedding.theme?.backgroundColor || '#f9ebe7',
                ink: wedding.theme?.textColor || '#7a514d',
                seal: wedding.theme?.primaryColor || '#a67068',
                date: wedding.wedding_date || wedding.starts_on || null,
                time: wedding.wedding_time || null,
                place: wedding.city || null,
            });
        },
        [
            hosts,
            wedding.city,
            wedding.headline,
            wedding.occasion,
            wedding.starts_on,
            wedding.theme,
            wedding.wedding_date,
            wedding.wedding_time,
        ],
    );

    return (
        <>
            <Head title={wedding.seo.title} />
            <InvitationIntroGate
                content={introContent}
                style={introStyle}
                sessionKey={`public-card:${wedding.id}:${introStyle}`}
                persistSession={false}
                fullscreen
                className="min-h-svh"
            >
                <main className="flex min-h-svh w-full items-center justify-center bg-[#1c1712] px-4 py-6 sm:p-8">
                    {card ? (
                        <div className="w-full max-w-[min(100%,28rem)]">
                            <ResponsiveCardCanvas
                                document={card.document}
                                width={card.width}
                                height={card.height}
                                musicUrl={wedding.music_url}
                                frameClassName="rounded-[1.2rem]"
                            />
                        </div>
                    ) : (
                        <p className="text-[#f4efe6]">This invitation does not have a card yet.</p>
                    )}
                </main>
                <PlatformBrandBadge hidden={hidePlatformBrand} href={wedding.create_cta_url || '/register'} />
            </InvitationIntroGate>
        </>
    );
}
