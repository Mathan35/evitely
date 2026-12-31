import { Link, usePage } from '@inertiajs/react';
import { Eye, Heart, Zap } from 'lucide-react';
import { GalleryLazyImage } from '@/components/marketing/gallery-lazy-image';
import {
    CardPreview,
    LinkPreview,
} from '@/components/marketing/gallery-previews';
import { InvitationCardFace } from '@/components/marketing/invitation-card-face';
import type { GalleryDesign } from '@/types/gallery';

export function businessCustomerId(pageUrl?: string): string | null {
    const source =
        pageUrl || (typeof window !== 'undefined' ? window.location.href : '');
    if (source) {
        try {
            const fromUrl = new URL(
                source,
                'http://invidora.local',
            ).searchParams.get('business_customer_id');
            if (fromUrl) {
                if (typeof window !== 'undefined') {
                    sessionStorage.setItem('business_customer_id', fromUrl);
                }
                return fromUrl;
            }
        } catch {
            // Ignore malformed gallery URLs and fall through to session storage.
        }
    }

    if (typeof window !== 'undefined') {
        return sessionStorage.getItem('business_customer_id');
    }

    return null;
}

export function customizeHref(design: GalleryDesign, pageUrl?: string): string {
    const query = new URLSearchParams({
        event_type: design.event_type,
        invitation_mode: design.kind === 'card' ? 'card' : 'link',
        gallery_template: design.id,
        theme: design.theme,
    });

    if (design.kind === 'card') {
        query.set('card_template', design.id);
        query.set('card_format', design.format);
    }

    const customerId = businessCustomerId(pageUrl);
    if (customerId) {
        query.set('business_customer_id', customerId);
    }

    return `/events/create?${query.toString()}`;
}

function FavoriteButton({
    saved,
    onToggle,
    compact = false,
}: {
    saved: boolean;
    onToggle: () => void;
    compact?: boolean;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from favorites' : 'Add to favorites'}
            className={`absolute z-20 grid place-items-center rounded-full bg-white/95 shadow-[0_8px_20px_-12px_rgba(28,24,20,0.55)] ring-1 ring-[#2b241c]/8 transition hover:scale-105 dark:bg-[#1c1814]/90 dark:ring-white/10 ${compact ? 'top-1.5 right-1.5 h-7 w-7' : 'top-2.5 right-2.5 h-9 w-9'}`}
        >
            <Heart
                className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} ${saved ? 'fill-[#e11d48] text-[#e11d48]' : 'text-[#8a8178]'}`}
            />
        </button>
    );
}

function DesignActions({
    design,
    preview,
    accent = '#c6a36a',
    dense = false,
}: {
    design: GalleryDesign;
    preview:
        | { type: 'dialog'; onPreview: (design: GalleryDesign) => void }
        | { type: 'link'; href: string };
    accent?: string;
    dense?: boolean;
}) {
    const page = usePage();
    const href = customizeHref(design, page.url);

    const previewClass = dense
        ? 'inline-flex h-7 min-w-0 flex-1 items-center justify-center gap-0.5 rounded-full border border-[#2b241c]/12 bg-white px-1.5 text-[9px] font-medium tracking-wide text-[#2b241c] transition hover:border-[#c6a36a]/50 dark:border-white/12 dark:bg-transparent dark:text-inherit'
        : 'inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border border-[#2b241c]/12 bg-white px-2.5 text-[11px] font-medium tracking-wide text-[#2b241c] transition hover:border-[#c6a36a]/50 hover:text-[#1c1814] dark:border-white/12 dark:bg-transparent dark:text-inherit';
    const customizeClass = dense
        ? 'inline-flex h-7 min-w-0 flex-1 items-center justify-center gap-0.5 rounded-full px-1.5 text-[9px] font-medium tracking-wide text-white shadow-[0_8px_14px_-10px_rgba(198,163,106,0.9)] transition hover:brightness-105'
        : 'inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium tracking-wide text-white shadow-[0_10px_18px_-12px_rgba(198,163,106,0.9)] transition hover:brightness-105';
    const iconClass = dense ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0';

    return (
        <div
            className={
                dense ? 'flex items-center gap-1' : 'grid grid-cols-2 gap-2'
            }
        >
            {preview.type === 'dialog' ? (
                <button
                    type="button"
                    className={previewClass}
                    onClick={() => preview.onPreview(design)}
                >
                    <Eye className={iconClass} aria-hidden />
                    <span className="truncate">Preview</span>
                </button>
            ) : (
                <Link href={preview.href} className={previewClass}>
                    <Eye className={iconClass} aria-hidden />
                    <span className="truncate">Preview</span>
                </Link>
            )}
            <Link
                href={href}
                className={customizeClass}
                style={{ backgroundColor: accent }}
            >
                <Zap className={iconClass} aria-hidden />
                <span className="truncate">{dense ? 'Edit' : 'Customize'}</span>
            </Link>
        </div>
    );
}

function DesignStage({
    design,
    compact = false,
}: {
    design: GalleryDesign;
    compact?: boolean;
}) {
    const isCard = design.kind === 'card';
    const inviteCard =
        isCard &&
        (design.event_type === 'wedding' ||
            design.event_type === 'housewarming' ||
            design.event_type === 'birthday' ||
            design.event_type === 'baby-shower' ||
            design.event_type === 'party' ||
            design.event_type === 'graduation' ||
            design.event_type === 'bridal-shower' ||
            design.event_type === 'corporate-event' ||
            design.event_type === 'custom');
    const src = design.image;
    const responsiveCardImage = undefined;
    const cover =
        design.kind === 'link' &&
        (design.event_type === 'wedding' ||
            design.event_type === 'birthday' ||
            design.event_type === 'corporate-event' ||
            design.event_type === 'baby-shower' ||
            design.event_type === 'party' ||
            design.event_type === 'bridal-shower' ||
            design.event_type === 'graduation' ||
            design.event_type === 'housewarming' ||
            design.event_type === 'custom');

    if (inviteCard) {
        const uniformStage =
            design.event_type === 'birthday' ||
            design.event_type === 'baby-shower' ||
            design.event_type === 'party' ||
            design.event_type === 'graduation' ||
            design.event_type === 'bridal-shower' ||
            design.event_type === 'housewarming' ||
            design.event_type === 'corporate-event' ||
            design.event_type === 'custom';
        const artW = design.image_width || 9;
        const artH = design.image_height || 16;
        const artRatio = artW / artH;
        const stageRatio = 3 / 4;
        // Birthday: cover-fill for even tiles. Blank-center occasions: contain so copy is never cropped.
        const coverFill = design.event_type === 'birthday';
        const fitByHeight = artRatio <= stageRatio;

        if (uniformStage) {
            const fitStyle = coverFill
                ? fitByHeight
                    ? { width: '100%', height: 'auto' }
                    : { height: '100%', width: 'auto' }
                : fitByHeight
                  ? { height: '100%', width: 'auto', maxWidth: '100%' }
                  : { width: '100%', height: 'auto', maxHeight: '100%' };

            return (
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#f3ebe1] dark:bg-[#1a1612]">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div
                            className="relative shrink-0"
                            style={{
                                aspectRatio: `${artW} / ${artH}`,
                                ...fitStyle,
                            }}
                        >
                            <InvitationCardFace
                                design={design}
                                variant="compact"
                                className="invitation-card-face--fill"
                                imageSizes={
                                    compact
                                        ? '(min-width: 640px) 7.5rem, 5.5rem'
                                        : '(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 46vw'
                                }
                            />
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="relative overflow-hidden bg-transparent">
                {/* Gallery tiles stay compact so copy fits the blank art center; Preview uses full face. */}
                <InvitationCardFace
                    design={design}
                    variant="compact"
                    imageSizes={
                        compact
                            ? '(min-width: 640px) 7.5rem, 5.5rem'
                            : '(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 46vw'
                    }
                />
            </div>
        );
    }

    return (
        <div className="relative aspect-square overflow-hidden bg-transparent">
            {src ? (
                <GalleryLazyImage
                    src={src}
                    srcSet={responsiveCardImage}
                    sizes={
                        responsiveCardImage
                            ? compact
                                ? '(min-width: 640px) 7.5rem, 5.5rem'
                                : '(min-width: 1280px) 25vw, (min-width: 640px) 45vw, 46vw'
                            : undefined
                    }
                    alt=""
                    className={`h-full w-full object-center ${cover ? 'object-cover' : 'object-contain'}`}
                    width={responsiveCardImage ? design.image_width : undefined}
                    height={
                        responsiveCardImage ? design.image_height : undefined
                    }
                    loading="lazy"
                    decoding="async"
                />
            ) : (
                <div
                    className={`flex aspect-square items-center justify-center overflow-hidden ${compact ? 'p-2' : 'p-3'}`}
                >
                    <div className="max-h-full max-w-[78%] [&_*]:max-w-full">
                        {isCard ? (
                            <CardPreview design={design} />
                        ) : (
                            <LinkPreview design={design} />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export function GalleryDesignCard({
    design,
    view,
    saved,
    onFavorite,
    preview,
    accent = '#c6a36a',
    featured = false,
    showStyle = true,
}: {
    design: GalleryDesign;
    view: 'grid' | 'list';
    saved: boolean;
    onFavorite: (id: string) => void;
    preview:
        | { type: 'dialog'; onPreview: (design: GalleryDesign) => void }
        | { type: 'link'; href: string };
    accent?: string;
    featured?: boolean;
    showStyle?: boolean;
}) {
    const sampleLine =
        design.sample?.headline?.trim() ||
        design.sample?.request_line?.trim()?.split('\n')[0] ||
        design.sample?.kicker?.trim() ||
        null;
    const kindLabel = design.kind === 'card' ? 'Digital card' : 'Event website';
    const moodChips = (design.moods ?? [])
        .filter(
            (mood) =>
                mood !== 'All Styles' &&
                mood !== 'Top Rated' &&
                mood !== design.style,
        )
        .slice(0, 3);

    if (view === 'list') {
        return (
            <article className="group flex h-full w-full items-stretch gap-2.5 rounded-[1.15rem] border border-[#2b241c]/8 bg-white p-2 shadow-[0_10px_24px_-22px_rgba(43,36,28,0.75)] transition duration-200 hover:border-[#c6a36a]/40 hover:shadow-[0_16px_32px_-24px_rgba(43,36,28,0.65)] sm:gap-3 sm:rounded-[1.25rem] sm:p-2.5 dark:border-white/10 dark:bg-card">
                <div className="relative h-[6.5rem] w-[4.85rem] shrink-0 self-center overflow-hidden rounded-[0.9rem] bg-[#f3ebe1] ring-1 ring-[#2b241c]/8 sm:h-[7rem] sm:w-[5.25rem] dark:bg-[#1a1612]">
                    <FavoriteButton
                        saved={saved}
                        onToggle={() => onFavorite(design.id)}
                        compact
                    />
                    {featured && (
                        <span className="absolute bottom-1.5 left-1.5 z-20 rounded-full bg-[#2b241c]/90 px-1.5 py-0.5 text-[8px] tracking-wide text-[#f4efe6]">
                            Featured
                        </span>
                    )}
                    <div className="absolute inset-0 [&_.invitation-card-face]:h-full [&_.invitation-card-face]:w-full">
                        <DesignStage design={design} compact />
                    </div>
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 py-0.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <h3 className="min-w-0 truncate text-[13px] leading-5 font-medium text-[#1c1814] sm:text-[15px] dark:text-inherit">
                            {design.name}
                        </h3>
                        <span className="inline-flex shrink-0 rounded-full bg-[#2b241c]/6 px-2 py-0.5 text-[9px] tracking-[0.08em] text-[#6d645b] uppercase dark:bg-white/10 dark:text-[#c9c0b5]">
                            {kindLabel}
                        </span>
                    </div>
                    {showStyle ? (
                        <p
                            className="truncate text-[11px] leading-4 tracking-wide"
                            style={{ color: accent }}
                        >
                            {design.style}
                        </p>
                    ) : null}
                    {sampleLine ? (
                        <p className="line-clamp-2 text-[11px] leading-4 text-[#7a7168] dark:text-[#a89f94]">
                            {sampleLine}
                        </p>
                    ) : null}
                    {(moodChips.length > 0 || design.format) && (
                        <div className="flex flex-wrap items-center gap-1">
                            {design.format ? (
                                <span className="rounded-md border border-[#2b241c]/10 px-1.5 py-0.5 text-[10px] tracking-wide text-[#8a8178] capitalize dark:border-white/10">
                                    {design.format}
                                </span>
                            ) : null}
                            {moodChips.slice(0, 2).map((mood) => (
                                <span
                                    key={mood}
                                    className="rounded-md bg-[#f6f0e8] px-1.5 py-0.5 text-[10px] tracking-wide text-[#6d645b] dark:bg-white/8 dark:text-[#c9c0b5]"
                                >
                                    {mood}
                                </span>
                            ))}
                        </div>
                    )}
                    <div className="pt-0.5">
                        <DesignActions
                            design={design}
                            preview={preview}
                            accent={accent}
                            dense
                        />
                    </div>
                </div>
            </article>
        );
    }

    return (
        <article className="group flex h-full w-full flex-col rounded-[1.05rem] border border-[#2b241c]/8 bg-white p-1 shadow-[0_14px_32px_-26px_rgba(43,36,28,0.8)] transition duration-300 hover:-translate-y-0.5 hover:border-[#c6a36a]/35 hover:shadow-[0_22px_44px_-26px_rgba(43,36,28,0.7)] sm:rounded-[1.45rem] sm:p-2.5 sm:shadow-[0_16px_36px_-28px_rgba(43,36,28,0.85)] dark:border-white/10 dark:bg-card">
            <div className="relative overflow-hidden rounded-[0.95rem] sm:rounded-[1.1rem]">
                <FavoriteButton
                    saved={saved}
                    onToggle={() => onFavorite(design.id)}
                    compact
                />
                {featured && (
                    <span className="absolute top-1.5 left-1.5 z-20 inline-flex items-center rounded-full bg-white/95 px-2 py-0.5 text-[9px] tracking-wide text-[#2b241c] shadow-sm ring-1 ring-[#2b241c]/8 sm:top-2.5 sm:left-2.5 sm:px-2.5 sm:py-1 sm:text-[10px]">
                        Featured
                    </span>
                )}
                <DesignStage design={design} />
            </div>
            <div className="mt-2 flex flex-1 flex-col px-0.5 pb-0.5 sm:mt-3 sm:px-1">
                <h3 className="line-clamp-2 text-[12px] leading-4 font-medium text-[#1c1814] sm:text-[15px] sm:leading-5 dark:text-inherit">
                    {design.name}
                </h3>
                {showStyle ? (
                    <p
                        className="mt-0.5 truncate text-[10px] leading-4 tracking-wide sm:mt-1 sm:text-[12px]"
                        style={{ color: accent }}
                    >
                        {design.style}
                    </p>
                ) : null}
                <div className="mt-auto pt-2 sm:pt-3">
                    <div className="sm:hidden">
                        <DesignActions
                            design={design}
                            preview={preview}
                            accent={accent}
                            dense
                        />
                    </div>
                    <div className="hidden sm:block">
                        <DesignActions
                            design={design}
                            preview={preview}
                            accent={accent}
                        />
                    </div>
                </div>
            </div>
        </article>
    );
}
