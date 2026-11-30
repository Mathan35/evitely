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
            .map((item) => {
                try {
                    if (item.startsWith('http')) {
                        const url = new URL(item);
                        if (url.pathname.startsWith('/storage/')) {
                            return url.pathname;
                        }
                    }
                } catch {
                    return item;
                }
                return item;
            })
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

function ClosedCardStack({
    document,
    width,
    height,
    images,
}: {
    document: CardDocument | null;
    width: number;
    height: number;
    images: string[];
}) {
    const layers = (document ? 1 : 0) + images.length;
    const pieces = [
        ...(document
            ? [
                  <div key="design" className="h-[11rem] w-[7.6rem] overflow-hidden rounded-xl shadow-[0_12px_24px_-14px_rgba(0,0,0,0.4)]">
                      <ResponsiveCardCanvas document={document} width={width} height={height} maxFitWidth={122} />
                  </div>,
              ]
            : []),
        ...images.map((src, index) => (
            <img
                key={`${src}-${index}`}
                src={src}
                alt=""
                draggable={false}
                className="h-[11rem] w-[7.6rem] rounded-xl object-cover shadow-[0_12px_24px_-14px_rgba(0,0,0,0.4)]"
            />
        )),
    ];

    return (
        <div className="relative mx-auto h-[12rem] w-[12rem]">
            {pieces.map((piece, index) => (
                <div
                    key={index}
                    className="absolute top-0 left-1/2"
                    style={{
                        zIndex: pieces.length - index,
                        transform: `translateX(calc(-50% + ${(index - (layers - 1) / 2) * 16}px)) rotate(${(index - (layers - 1) / 2) * 7}deg)`,
                    }}
                >
                    {piece}
                </div>
            ))}
        </div>
    );
}

function OpenedCardShow({
    document,
    width,
    height,
    images,
    activeIndex,
    onSelect,
}: {
    document: CardDocument | null;
    width: number;
    height: number;
    images: string[];
    activeIndex: number;
    onSelect: (index: number) => void;
}) {
    const total = (document ? 1 : 0) + images.length;
    const index = Math.min(Math.max(0, activeIndex), Math.max(0, total - 1));
    const showingDesign = Boolean(document) && index === 0;
    const imageSrc = document ? images[index - 1] : images[index];

    return (
        <div className="mx-auto w-full max-w-sm">
            {showingDesign && document ? (
                <div key={`design-${index}`} className="invite-open-card">
                    <ResponsiveCardCanvas
                        document={document}
                        width={width}
                        height={height}
                        maxFitWidth={420}
                        frameClassName="rounded-[1.4rem] border border-[var(--w-accent)]/25 bg-[var(--w-surface)] shadow-[0_18px_36px_-16px_rgba(0,0,0,0.4)]"
                    />
                </div>
            ) : (
                <img
                    key={`${imageSrc}-${index}`}
                    src={imageSrc}
                    alt=""
                    draggable={false}
                    className="invite-open-card mx-auto aspect-[3/4] w-full rounded-[1.4rem] border border-[var(--w-accent)]/25 object-contain bg-[var(--w-surface)] shadow-[0_18px_36px_-16px_rgba(0,0,0,0.4)]"
                />
            )}
            {total > 1 ? (
                <div className="mt-5 flex justify-center gap-3">
                    {document ? (
                        <button
                            type="button"
                            onClick={() => onSelect(0)}
                            className={cn(
                                'h-[4.6rem] w-[3.3rem] overflow-hidden rounded-lg border transition duration-300',
                                index === 0 ? 'scale-105 border-[var(--w-accent)] shadow-md' : 'border-[var(--w-accent)]/20 opacity-80',
                            )}
                        >
                            <ResponsiveCardCanvas document={document} width={width} height={height} maxFitWidth={52} />
                        </button>
                    ) : null}
                    {images.map((src, imageIndex) => {
                        const slide = (document ? 1 : 0) + imageIndex;
                        return (
                            <button
                                key={`${src}-thumb-${imageIndex}`}
                                type="button"
                                onClick={() => onSelect(slide)}
                                className={cn(
                                    'h-[4.6rem] w-[3.3rem] overflow-hidden rounded-lg border transition duration-300',
                                    index === slide ? 'scale-105 border-[var(--w-accent)] shadow-md' : 'border-[var(--w-accent)]/20 opacity-80',
                                )}
                            >
                                <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />
                            </button>
                        );
                    })}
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
                {open ? null : hasOwnImages || hasUserCard ? (
                    <ClosedCardStack
                        document={hasUserCard ? userCard?.document ?? null : null}
                        width={cardW}
                        height={cardH}
                        images={ownImages}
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
                    {hasOwnImages || (hasUserCard && userCard?.document) ? (
                        <OpenedCardShow
                            document={hasUserCard ? userCard?.document ?? null : null}
                            width={cardW}
                            height={cardH}
                            images={ownImages}
                            activeIndex={ownIndex}
                            onSelect={setOwnIndex}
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
