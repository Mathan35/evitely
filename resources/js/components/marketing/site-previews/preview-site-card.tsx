import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ResponsiveCardCanvas } from '@/components/cards/responsive-card-canvas';
import { PreviewInvitationCard } from '@/components/marketing/site-previews/preview-invitation-card';
import { cn } from '@/lib/utils';
import type { GalleryDesign } from '@/types/gallery';
import type { CardDocument } from '@/types/wedding';

export type PreviewUserCard = {
    event_id?: number | string;
    document: CardDocument | null;
    width?: number;
    height?: number;
    /** Guest-uploaded card photos, max 4. */
    images?: string[];
};

export function ownCardImagesFromDetails(
    details?: Record<string, string | null | undefined> | null,
): string[] {
    const raw = details?.own_card_images;
    if (!raw) {
        return [];
    }
    try {
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed
            .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
            .slice(0, 4);
    } catch {
        return [];
    }
}

/** Closed peek: a small contained stack, not the opened card. */
export function OwnCardPeek({ images }: { images: string[] }) {
    const cards = images.slice(0, 4);

    return (
        <div className="relative mx-auto h-[11.5rem] w-[9rem]">
            {cards.map((src, index) => (
                <img
                    key={`${src}-${index}`}
                    src={src}
                    alt=""
                    draggable={false}
                    className="absolute top-0 left-1/2 h-[11rem] w-[7.6rem] rounded-xl object-cover shadow-[0_12px_24px_-14px_rgba(0,0,0,0.4)]"
                    style={{
                        zIndex: cards.length - index,
                        transform: `translateX(calc(-50% + ${(index - (cards.length - 1) / 2) * 14}px)) rotate(${(index - (cards.length - 1) / 2) * 6}deg)`,
                    }}
                />
            ))}
        </div>
    );
}

/** Opened invitation: one large card, thumbnails underneath. */
export function OwnCardPhotos({
    images,
    activeIndex,
    onSelect,
}: {
    images: string[];
    activeIndex?: number;
    onSelect?: (index: number) => void;
}) {
    const cards = images.slice(0, 4);
    const [localIndex, setLocalIndex] = useState(0);
    const index = Math.min(activeIndex ?? localIndex, Math.max(0, cards.length - 1));
    const select = onSelect ?? setLocalIndex;

    return (
        <div className="mx-auto w-full max-w-sm">
            <img
                key={`${cards[index]}-${index}`}
                src={cards[index]}
                alt=""
                draggable={false}
                className="invite-open-card mx-auto aspect-[3/4] w-full rounded-[1.4rem] border border-[var(--w-accent)]/25 object-cover shadow-[0_18px_36px_-16px_rgba(0,0,0,0.4)]"
            />
            {cards.length > 1 ? (
                <div className="mt-5 flex justify-center gap-3">
                    {cards.map((src, thumbIndex) => (
                        <button
                            key={`${src}-thumb-${thumbIndex}`}
                            type="button"
                            onClick={() => select(thumbIndex)}
                            className={cn(
                                'h-[4.6rem] w-[3.3rem] overflow-hidden rounded-lg border transition duration-300',
                                index === thumbIndex
                                    ? 'scale-105 border-[var(--w-accent)] shadow-md'
                                    : 'border-[var(--w-accent)]/20 opacity-80 hover:opacity-100',
                            )}
                        >
                            <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}

export function PreviewSiteCard({
    title,
    invitationCard,
    userCard,
    fallbackSrc,
    designName,
    outlineBtn,
    open,
    onToggle,
    desktop = false,
    sectionId = 'gh-card',
}: {
    title: string;
    invitationCard?: GalleryDesign | null;
    userCard?: PreviewUserCard | null;
    fallbackSrc: string;
    designName: string;
    outlineBtn: string;
    open: boolean;
    onToggle: () => void;
    desktop?: boolean;
    sectionId?: string;
}) {
    const ownImages = (userCard?.images ?? []).filter(Boolean).slice(0, 4);
    const hasOwnImages = ownImages.length > 0;
    const [ownIndex, setOwnIndex] = useState(0);
    const hasUserCard = Boolean(userCard?.document);
    const cardW = userCard?.width || 1080;
    const cardH = userCard?.height || 1440;

    return (
        <section id={sectionId} data-preview-reveal className={cn('preview-reveal relative px-5 pt-12 pb-6 text-center', desktop && 'px-10 pt-16')}>
            <p className="text-[10px] tracking-[0.34em] text-[var(--w-accent)] uppercase">The Card</p>
            <h3 className="mt-3 font-serif text-4xl font-light tracking-tight">{title}</h3>
            <div className="relative mx-auto mt-10 flex w-full max-w-lg items-center justify-center">
                {hasOwnImages ? (
                    open ? null : <OwnCardPeek images={ownImages} />
                ) : hasUserCard && userCard?.document ? (
                    <ResponsiveCardCanvas
                        document={userCard.document}
                        width={cardW}
                        height={cardH}
                        frameClassName="rounded-[1.2rem] border border-[var(--w-accent)]/25 bg-[var(--w-surface)] shadow-[0_16px_30px_-12px_rgba(0,0,0,0.35)]"
                    />
                ) : (
                    <PreviewInvitationCard card={invitationCard} fallbackSrc={fallbackSrc} alt="" compact />
                )}
            </div>
            <button
                type="button"
                onClick={onToggle}
                className={cn('mx-auto mt-8 inline-flex items-center gap-2 px-7 py-2.5 text-[11px] tracking-[0.22em] uppercase', outlineBtn)}
            >
                <ChevronDown className={`h-3.5 w-3.5 transition ${open ? 'rotate-180' : ''}`} />
                {open ? 'Hide invitation' : 'View invitation'}
            </button>
            {open ? (
                <div className="invite-open-stage mt-8">
                    <div className="preview-envelope-flap mx-auto mb-[-8px] h-10 w-full max-w-sm origin-top rounded-t-[1.2rem] bg-[var(--w-accent)]/35" aria-hidden />
                    {hasOwnImages ? (
                        <OwnCardPhotos
                            images={ownImages}
                            activeIndex={ownIndex}
                            onSelect={setOwnIndex}
                        />
                    ) : hasUserCard && userCard?.document ? (
                        <ResponsiveCardCanvas
                            document={userCard.document}
                            width={cardW}
                            height={cardH}
                            frameClassName="invite-open-card rounded-[1.4rem] border border-[var(--w-accent)]/25 bg-[var(--w-surface)] shadow-[0_16px_30px_-12px_rgba(0,0,0,0.35)] max-w-sm"
                        />
                    ) : (
                        <div className="invite-open-card">
                            <PreviewInvitationCard
                                card={invitationCard}
                                fallbackSrc={fallbackSrc}
                                alt={`${designName} invitation card`}
                            />
                        </div>
                    )}
                </div>
            ) : null}
        </section>
    );
}
