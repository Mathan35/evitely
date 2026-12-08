import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useInvitationCopy } from '@/hooks/use-invitation-copy';
import {
    createHeroGlints,
    dawnSunProgress,
    drawDawnHeroSea,
    drawGoldenHourHeroSea,
} from '@/lib/beach-intro-canvas';
import { resolveHeroStyleId, type HeroStyleId } from '@/lib/hero-section-styles';
import { cn } from '@/lib/utils';

export type SiteHeroSectionProps = {
    styleId?: string | null;
    /** Section element id — defaults to `gh-home` (use `hw-home` / `cu-home` when needed). */
    sectionId?: string;
    heroSrc: string;
    alt: string;
    desktop?: boolean;
    /** Editor / device-framed canvas — avoid viewport min-heights that break the shell. */
    framed?: boolean;
    kicker: string;
    title: ReactNode;
    message: string;
    eventLine: string;
    allowRsvp: boolean;
    onRsvp: () => void;
    onGuests: () => void;
    heroRef?: Ref<HTMLImageElement>;
    mediaStyle?: CSSProperties;
    extras?: ReactNode;
    className?: string;
};

const SQUARE_CTA: HeroStyleId[] = ['atelier', 'veil', 'sonnet', 'folio', 'mirage'];

function HeroCtas({
    allowRsvp,
    onRsvp,
    onGuests,
    desktop,
    variant,
}: {
    allowRsvp: boolean;
    onRsvp: () => void;
    onGuests: () => void;
    desktop?: boolean;
    variant: HeroStyleId;
}) {
    const ui = useInvitationCopy();
    const squared = SQUARE_CTA.includes(variant);
    const solid = cn(
        'inline-flex flex-1 items-center justify-center px-6 py-3 text-[11px] tracking-[0.2em] uppercase transition',
        squared ? 'rounded-sm bg-[var(--w-accent)] text-[var(--w-btn)]' : 'rounded-full bg-[var(--w-accent)] text-[var(--w-btn)]',
        !allowRsvp && 'cursor-not-allowed opacity-45',
    );
    const ghost = cn(
        'inline-flex flex-1 items-center justify-center border px-6 py-3 text-[11px] tracking-[0.2em] text-white uppercase transition',
        squared ? 'rounded-sm border-white/55' : 'rounded-full border-white/70',
        (variant === 'prism' || variant === 'ember') && 'border-white/50 bg-white/5 backdrop-blur-[2px]',
    );

    return (
        <div
            className={cn(
                'site-hero__ctas mt-8 flex w-full max-w-xs flex-col gap-3',
                desktop && 'max-w-md flex-row',
                (variant === 'horizon' || variant === 'veil' || variant === 'folio') && 'mt-6',
            )}
        >
            <button type="button" onClick={onRsvp} disabled={!allowRsvp} className={solid}>
                {ui.heroRsvp}
            </button>
            <button type="button" onClick={onGuests} className={ghost}>
                {ui.heroGuests}
            </button>
        </div>
    );
}

function HeroCopy({
    style,
    desktop,
    kicker,
    title,
    message,
    eventLine,
    extras,
    allowRsvp,
    onRsvp,
    onGuests,
}: {
    style: HeroStyleId;
    desktop?: boolean;
    kicker: string;
    title: ReactNode;
    message: string;
    eventLine: string;
    extras?: ReactNode;
    allowRsvp: boolean;
    onRsvp: () => void;
    onGuests: () => void;
}) {
    const titleSize = desktop ? 'text-[clamp(2.75rem,6vw,4.1rem)]' : 'text-[clamp(2.1rem,11vw,2.85rem)]';
    const folioTitle = desktop ? 'text-[clamp(3.4rem,8vw,5.6rem)]' : 'text-[clamp(2.6rem,13vw,3.4rem)]';
    const messageSize = cn('mt-6 max-w-md text-[14px] leading-7 text-white/90', desktop && 'max-w-xl text-[16px] leading-8');

    if (style === 'horizon') {
        return (
            <div className="site-hero__copy site-hero__copy--horizon site-hero__copy--bottom absolute inset-0 z-[12] flex flex-col justify-end text-white">
                <div className={cn('site-hero__horizon-stack max-w-3xl', desktop ? 'text-left' : 'mx-auto text-center')}>
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <h1 className={cn('site-hero__title mt-3 font-serif font-light tracking-tight sm:mt-4', titleSize)}>{title}</h1>
                    <div className="site-hero__horizon-rule mt-4 sm:mt-5" aria-hidden />
                    <p className={cn(messageSize, desktop ? 'mt-4 sm:mt-5' : 'mx-auto mt-4 sm:mt-5')}>{message}</p>
                    <p className="mt-3 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-4">{eventLine}</p>
                    {extras}
                    <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                </div>
            </div>
        );
    }

    if (style === 'veil') {
        return (
            <div className="site-hero__copy site-hero__copy--veil site-hero__copy--center absolute inset-0 z-[12] flex items-center justify-center">
                <div className="site-hero__veil-band w-full max-w-3xl px-5 py-7 text-center text-white sm:px-10 sm:py-10">
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <h1 className={cn('site-hero__title mt-3 font-serif font-light tracking-tight sm:mt-4', titleSize)}>{title}</h1>
                    <p className={cn(messageSize, 'mx-auto')}>{message}</p>
                    <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
                    {extras}
                    <div className="flex justify-center">
                        <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                    </div>
                </div>
            </div>
        );
    }

    if (style === 'prism') {
        return (
            <div
                className={cn(
                    'site-hero__copy site-hero__copy--prism site-hero__copy--center absolute inset-0 z-[12] flex flex-col justify-center text-white',
                    desktop ? 'items-start text-left' : 'items-center text-center',
                )}
            >
                <div className={cn('site-hero__prism-stack max-w-2xl', !desktop && 'mx-auto')}>
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <h1 className={cn('site-hero__title mt-4 font-serif font-light tracking-tight sm:mt-5', titleSize)}>{title}</h1>
                    <p className={cn(messageSize, !desktop && 'mx-auto')}>{message}</p>
                    <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
                    {extras}
                    <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                </div>
            </div>
        );
    }

    if (style === 'atelier') {
        return (
            <div className="site-hero__copy site-hero__copy--atelier site-hero__copy--center absolute inset-0 z-[12] flex items-center justify-center text-center text-white">
                <div className="site-hero__atelier-frame relative flex w-full max-w-3xl flex-col items-center px-5 py-8 sm:px-10 sm:py-12">
                    <span className="site-hero__atelier-corner site-hero__atelier-corner--tl" aria-hidden />
                    <span className="site-hero__atelier-corner site-hero__atelier-corner--tr" aria-hidden />
                    <span className="site-hero__atelier-corner site-hero__atelier-corner--bl" aria-hidden />
                    <span className="site-hero__atelier-corner site-hero__atelier-corner--br" aria-hidden />
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <h1 className={cn('site-hero__title mt-4 font-serif font-light tracking-tight sm:mt-5', titleSize)}>{title}</h1>
                    <p className={cn(messageSize, 'mx-auto')}>{message}</p>
                    <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
                    {extras}
                    <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                </div>
            </div>
        );
    }

    if (style === 'sonnet') {
        return (
            <div className="site-hero__copy site-hero__copy--sonnet site-hero__copy--center absolute inset-0 z-[12] flex items-center justify-center text-center text-white">
                {desktop ? (
                    <p className="site-hero__side-ribbon pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-[10px] tracking-[0.42em] uppercase opacity-80 lg:left-8">
                        {eventLine}
                    </p>
                ) : null}
                <div className="site-hero__sonnet-stack max-w-2xl">
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <h1 className={cn('site-hero__title mt-5 font-serif font-light tracking-tight sm:mt-6', titleSize)}>{title}</h1>
                    <div className="site-hero__sonnet-rule mx-auto mt-5 sm:mt-6" aria-hidden />
                    <p className={cn(messageSize, 'mx-auto')}>{message}</p>
                    {!desktop ? <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p> : null}
                    {extras}
                    <div className="flex justify-center">
                        <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                    </div>
                </div>
            </div>
        );
    }

    if (style === 'ember') {
        return (
            <div className="site-hero__copy site-hero__copy--ember site-hero__copy--center absolute inset-0 z-[12] flex flex-col items-center justify-center text-center text-white">
                <div className="site-hero__ember-glow" aria-hidden />
                <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                <h1 className={cn('site-hero__title mt-4 font-serif font-light tracking-tight sm:mt-5', titleSize)}>{title}</h1>
                <p className={cn(messageSize)}>{message}</p>
                <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
                {extras}
                <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
            </div>
        );
    }

    if (style === 'folio') {
        return (
            <div
                className={cn(
                    'site-hero__copy site-hero__copy--folio site-hero__copy--bottom absolute inset-0 z-[12] flex flex-col justify-end text-white',
                    desktop ? 'items-stretch' : 'items-center text-center',
                )}
            >
                <h1
                    className={cn(
                        'site-hero__title site-hero__folio-title font-serif font-light tracking-tight',
                        folioTitle,
                        desktop ? 'text-left' : 'text-center',
                    )}
                >
                    {title}
                </h1>
                <div className={cn('site-hero__folio-panel mt-4 sm:mt-6', desktop ? 'max-w-xl text-left' : 'mx-auto max-w-md text-center')}>
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <p className={cn(messageSize, 'mt-3')}>{message}</p>
                    <p className="mt-3 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-4">{eventLine}</p>
                    {extras}
                    <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                </div>
            </div>
        );
    }

    if (style === 'mirage') {
        return (
            <div className="site-hero__copy site-hero__copy--mirage site-hero__copy--center absolute inset-0 z-[12] grid text-white md:grid-cols-2">
                <div className={cn('flex flex-col justify-center', desktop ? 'text-left' : 'col-span-full items-center text-center')}>
                    <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                    <h1 className={cn('site-hero__title mt-4 font-serif font-light tracking-tight sm:mt-5', titleSize)}>{title}</h1>
                </div>
                <div className={cn('flex flex-col justify-center', desktop ? 'text-left' : 'col-span-full items-center text-center')}>
                    <p className={cn(messageSize, 'mt-0')}>{message}</p>
                    <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
                    {extras}
                    <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                </div>
            </div>
        );
    }

    if (style === 'cascade') {
        return (
            <div className="site-hero__copy site-hero__copy--cascade site-hero__copy--center absolute inset-0 z-[12] flex flex-col items-center justify-center text-center text-white">
                <p className="site-hero__kicker site-hero__cascade-line text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
                <h1 className={cn('site-hero__title site-hero__cascade-line mt-4 font-serif font-light tracking-tight sm:mt-5', titleSize)}>{title}</h1>
                <p className={cn(messageSize, 'site-hero__cascade-line')}>{message}</p>
                <p className="site-hero__cascade-line mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
                {extras}
                <div className="site-hero__cascade-line">
                    <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
                </div>
            </div>
        );
    }

    if (style === 'beachgold' || style === 'beachdawn') {
        const beachTitle = desktop
            ? 'text-[clamp(3.1rem,7vw,5.75rem)]'
            : 'text-[clamp(2.45rem,11vw,3.4rem)]';
        return (
            <div
                className={cn(
                    'site-hero__copy site-hero__copy--beach site-hero__copy--center absolute inset-0 z-[12] flex flex-col items-center justify-center text-center',
                    style === 'beachgold' ? 'site-hero__copy--beachgold' : 'site-hero__copy--beachdawn',
                )}
            >
                <p className="site-hero__kicker site-hero__beach-kicker">{kicker}</p>
                <h1
                    className={cn(
                        'site-hero__title site-hero__beach-title mt-4 max-w-4xl font-serif font-normal italic leading-none tracking-tight sm:mt-5',
                        beachTitle,
                    )}
                >
                    {title}
                </h1>
                <p className="site-hero__beach-message mt-5 max-w-2xl font-serif text-xl leading-relaxed sm:mt-6 sm:text-2xl">
                    {message}
                </p>
                <p className="site-hero__beach-event mt-6 sm:mt-8">{eventLine}</p>
                {extras}
                <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
            </div>
        );
    }

    if (style === 'royal') {
        const royalTitle = desktop
            ? 'text-[clamp(3.4rem,7.5vw,6.25rem)]'
            : 'text-[clamp(2.6rem,12vw,3.6rem)]';
        return (
            <div className="site-hero__copy site-hero__copy--royal site-hero__copy--center absolute inset-0 z-[12] flex flex-col items-center justify-center text-center text-[#faf6f0]">
                <p className="site-hero__kicker text-[11px] font-medium tracking-[0.34em] text-[#d4af37] uppercase sm:text-xs">
                    {kicker}
                </p>
                <h1
                    className={cn(
                        'site-hero__title site-hero__royal-title mt-4 font-serif font-semibold tracking-wide italic leading-[1.02] sm:mt-5',
                        royalTitle,
                    )}
                >
                    {title}
                </h1>
                <p
                    className={cn(
                        'site-hero__royal-message mt-5 max-w-xl font-serif text-[17px] leading-relaxed text-[#d6d3cd] sm:mt-6 sm:text-2xl',
                    )}
                >
                    {message}
                </p>
                <p className="site-hero__royal-event mt-6 inline-flex items-center gap-3 text-[11px] tracking-[0.22em] text-[#faf6f0] uppercase sm:mt-7 sm:gap-5 sm:text-sm">
                    <span>{eventLine}</span>
                </p>
                {extras}
                <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
            </div>
        );
    }

    // cinema
    return (
        <div className="site-hero__copy site-hero__copy--cinema site-hero__copy--center absolute inset-0 z-[12] flex flex-col items-center justify-center text-center text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)]">
            <p className="site-hero__kicker text-[10px] tracking-[0.34em] uppercase opacity-90 sm:text-[11px]">{kicker}</p>
            <h1 className={cn('site-hero__title mt-4 font-serif font-light tracking-tight sm:mt-5', titleSize)}>{title}</h1>
            <p className={cn(messageSize)}>{message}</p>
            <p className="mt-4 text-[11px] tracking-[0.22em] text-white/92 uppercase sm:mt-5">{eventLine}</p>
            {extras}
            <HeroCtas allowRsvp={allowRsvp} onRsvp={onRsvp} onGuests={onGuests} desktop={desktop} variant={style} />
        </div>
    );
}

function scrollParent(node: HTMLElement): HTMLElement | null {
    let el: HTMLElement | null = node.parentElement;
    while (el) {
        const style = window.getComputedStyle(el);
        if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 8) {
            return el;
        }
        el = el.parentElement;
    }
    return null;
}

type HeroEntranceParts = {
    style: HeroStyleId;
    section: HTMLElement;
    media: HTMLElement;
    stage: HTMLElement | null;
    copy: HTMLElement | null;
    compact: boolean;
};

/** Style-aware entrance — GPU props only (transform / opacity / clip-path). */
function buildHeroEntrance(tl: gsap.core.Timeline, parts: HeroEntranceParts): void {
    const { style, section, media, stage, copy, compact } = parts;
    const kickerEl = section.querySelector<HTMLElement>('.site-hero__kicker');
    const titleEl = section.querySelector<HTMLElement>('.site-hero__title');
    const ctaEl = section.querySelector<HTMLElement>('.site-hero__ctas');
    const support = Array.from(
        section.querySelectorAll<HTMLElement>('.site-hero__copy p:not(.site-hero__kicker)'),
    );
    const fx = section.querySelector<HTMLElement>('.site-hero__fx');
    const wash = section.querySelector<HTMLElement>('.site-hero__wash');
    const mediaScale = compact ? 1.06 : 1.14;

    const riseCopy = (nodes: Array<HTMLElement | null>, at = 0.2, y = 56) => {
        const list = nodes.filter((node): node is HTMLElement => node !== null);
        if (list.length === 0) {
            return;
        }
        tl.fromTo(
            list,
            { y, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.05, ease: 'power3.out', stagger: 0.12 },
            at,
        );
    };

    switch (style) {
        case 'veil': {
            const band = section.querySelector<HTMLElement>('.site-hero__veil-band');
            tl.fromTo(
                media,
                { scale: mediaScale, opacity: 0.72 },
                { scale: 1, opacity: 1, duration: 2.2, ease: 'power2.out' },
                0,
            );
            if (band) {
                tl.fromTo(
                    band,
                    { clipPath: 'inset(42% 0 42% 0)', opacity: 0 },
                    { clipPath: 'inset(0% 0 0% 0)', opacity: 1, duration: 1.25, ease: 'power3.inOut' },
                    0.12,
                );
            }
            riseCopy([kickerEl, titleEl, ...support, ctaEl], 0.35, 36);
            break;
        }
        case 'cascade': {
            const lines = section.querySelectorAll<HTMLElement>('.site-hero__cascade-line');
            tl.fromTo(
                media,
                { scale: mediaScale },
                { scale: 1, duration: 2.4, ease: 'power2.out' },
                0,
            );
            if (wash) {
                tl.fromTo(wash, { opacity: 0.35 }, { opacity: 1, duration: 1.4, ease: 'power1.out' }, 0);
            }
            if (lines.length > 0) {
                tl.fromTo(
                    lines,
                    { y: 48, opacity: 0, clipPath: 'inset(100% 0 0 0)' },
                    {
                        y: 0,
                        opacity: 1,
                        clipPath: 'inset(0% 0 0 0)',
                        duration: 0.95,
                        ease: 'power3.out',
                        stagger: 0.11,
                    },
                    0.18,
                );
            }
            break;
        }
        case 'atelier': {
            const frame = section.querySelector<HTMLElement>('.site-hero__atelier-frame');
            const corners = section.querySelectorAll<HTMLElement>('.site-hero__atelier-corner');
            tl.fromTo(
                media,
                { scale: compact ? 1.08 : 1.18 },
                { scale: 1, duration: 2.35, ease: 'power2.out' },
                0,
            );
            if (frame) {
                tl.fromTo(
                    frame,
                    { scale: 0.92, opacity: 0 },
                    { scale: 1, opacity: 1, duration: 1.15, ease: 'power3.out' },
                    0.1,
                );
            }
            if (corners.length > 0) {
                tl.fromTo(
                    corners,
                    { scale: 0, opacity: 0 },
                    { scale: 1, opacity: 1, duration: 0.7, ease: 'power2.out', stagger: 0.06 },
                    0.28,
                );
            }
            riseCopy([kickerEl, titleEl, ...support, ctaEl], 0.32, 40);
            break;
        }
        case 'prism': {
            // Keep media full-bleed — never clip it away (that flashed section black).
            tl.fromTo(
                media,
                { scale: mediaScale },
                { scale: 1, duration: 2.2, ease: 'power2.out' },
                0,
            );
            if (fx) {
                tl.fromTo(
                    fx,
                    { opacity: 0, clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' },
                    {
                        opacity: 1,
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
                        duration: 1.35,
                        ease: 'power3.inOut',
                    },
                    0.08,
                );
            }
            const stack = section.querySelector<HTMLElement>('.site-hero__prism-stack');
            if (stack) {
                tl.fromTo(
                    stack,
                    { x: compact ? 0 : -36, y: 40, opacity: 0 },
                    { x: 0, y: 0, opacity: 1, duration: 1.1, ease: 'power3.out' },
                    0.28,
                );
            } else {
                riseCopy([kickerEl, titleEl, ...support, ctaEl], 0.3);
            }
            break;
        }
        case 'ember': {
            const glow = section.querySelector<HTMLElement>('.site-hero__ember-glow');
            const embers = section.querySelectorAll<HTMLElement>('.site-hero__embers span');
            tl.fromTo(
                media,
                { scale: mediaScale, opacity: 0.65 },
                { scale: 1, opacity: 1, duration: 2.3, ease: 'power2.out' },
                0,
            );
            if (glow) {
                tl.fromTo(
                    glow,
                    { scale: 0.6, opacity: 0 },
                    { scale: 1, opacity: 1, duration: 1.4, ease: 'power2.out' },
                    0.05,
                );
            }
            if (embers.length > 0) {
                tl.fromTo(
                    embers,
                    { scale: 0, opacity: 0 },
                    { scale: 1, opacity: 1, duration: 0.8, ease: 'power2.out', stagger: 0.07 },
                    0.25,
                );
            }
            riseCopy([kickerEl, titleEl, ...support, ctaEl], 0.3, 44);
            break;
        }
        case 'horizon': {
            const rule = section.querySelector<HTMLElement>('.site-hero__horizon-rule');
            const stack = section.querySelector<HTMLElement>('.site-hero__horizon-stack');
            tl.fromTo(
                media,
                { scale: mediaScale, yPercent: compact ? 4 : 8 },
                { scale: 1, yPercent: 0, duration: 2.2, ease: 'power2.out' },
                0,
            );
            if (stack) {
                tl.fromTo(
                    stack,
                    { y: 64, opacity: 0 },
                    { y: 0, opacity: 1, duration: 1.15, ease: 'power3.out' },
                    0.18,
                );
            } else {
                riseCopy([kickerEl, titleEl, ...support, ctaEl], 0.2);
            }
            if (rule) {
                tl.fromTo(
                    rule,
                    { scaleX: 0, opacity: 0 },
                    { scaleX: 1, opacity: 1, duration: 0.9, ease: 'power2.out' },
                    0.42,
                );
            }
            break;
        }
        case 'sonnet': {
            const ribbon = section.querySelector<HTMLElement>('.site-hero__side-ribbon');
            const rule = section.querySelector<HTMLElement>('.site-hero__sonnet-rule');
            tl.fromTo(
                media,
                { scale: mediaScale },
                { scale: 1, duration: 2.35, ease: 'power2.out' },
                0,
            );
            if (ribbon) {
                // Opacity only — CSS keeps translateY(-50%) rotate(180deg) for vertical ribbon.
                tl.fromTo(
                    ribbon,
                    { opacity: 0 },
                    { opacity: 0.8, duration: 1.1, ease: 'power3.out' },
                    0.15,
                );
            }
            riseCopy([kickerEl, titleEl], 0.22, 48);
            if (rule) {
                tl.fromTo(
                    rule,
                    { scaleX: 0, opacity: 0 },
                    { scaleX: 1, opacity: 1, duration: 0.75, ease: 'power2.out' },
                    0.48,
                );
            }
            riseCopy([...support, ctaEl], 0.52, 36);
            break;
        }
        case 'folio': {
            const panel = section.querySelector<HTMLElement>('.site-hero__folio-panel');
            tl.fromTo(
                media,
                { scale: compact ? 1.05 : 1.12 },
                { scale: 1, duration: 2.2, ease: 'power2.out' },
                0,
            );
            if (titleEl) {
                tl.fromTo(
                    titleEl,
                    { y: 80, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
                    { y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'power3.out' },
                    0.12,
                );
            }
            if (panel) {
                tl.fromTo(
                    panel,
                    { y: 48, opacity: 0 },
                    { y: 0, opacity: 1, duration: 1, ease: 'power3.out' },
                    0.4,
                );
            }
            break;
        }
        case 'mirage': {
            const cols = copy ? Array.from(copy.children) as HTMLElement[] : [];
            tl.fromTo(
                media,
                { scale: mediaScale, xPercent: compact ? 0 : -3 },
                { scale: 1, xPercent: 0, duration: 2.25, ease: 'power2.out' },
                0,
            );
            if (cols[0]) {
                tl.fromTo(
                    cols[0],
                    { x: compact ? 0 : -48, opacity: 0 },
                    { x: 0, opacity: 1, duration: 1.1, ease: 'power3.out' },
                    0.2,
                );
            }
            if (cols[1]) {
                tl.fromTo(
                    cols[1],
                    { x: compact ? 0 : 48, y: compact ? 36 : 0, opacity: 0 },
                    { x: 0, y: 0, opacity: 1, duration: 1.1, ease: 'power3.out' },
                    0.32,
                );
            }
            break;
        }
        case 'beachgold':
        case 'beachdawn': {
            tl.fromTo(
                media,
                { scale: compact ? 1.06 : 1.12 },
                { scale: 1, duration: 2.45, ease: 'power2.out' },
                0,
            );
            if (wash) {
                tl.fromTo(wash, { opacity: 0.4 }, { opacity: 1, duration: 1.35, ease: 'power1.out' }, 0);
            }
            const foliage = section.querySelector<HTMLElement>('.site-hero__foliage');
            if (foliage) {
                tl.fromTo(
                    foliage,
                    { y: 28, opacity: 0 },
                    {
                        y: 0,
                        opacity: style === 'beachdawn' ? 0.92 : 0.85,
                        duration: 1.15,
                        ease: 'power2.out',
                    },
                    0.16,
                );
            }
            const beachMsg = section.querySelector<HTMLElement>('.site-hero__beach-message');
            const beachEvent = section.querySelector<HTMLElement>('.site-hero__beach-event');
            riseCopy([kickerEl, titleEl], 0.28, 36);
            riseCopy([beachMsg, beachEvent, ctaEl], 0.46, 26);
            break;
        }
        case 'royal': {
            void stage;
            tl.fromTo(
                media,
                { scale: compact ? 1.08 : 1.14, opacity: 0.55 },
                { scale: 1, opacity: 1, duration: 2.6, ease: 'power2.out' },
                0,
            );
            if (wash) {
                tl.fromTo(wash, { opacity: 0.4 }, { opacity: 1, duration: 1.4, ease: 'power1.out' }, 0);
            }
            const filigree = section.querySelectorAll<HTMLElement>('.site-hero__filigree');
            if (filigree.length > 0) {
                tl.fromTo(
                    filigree,
                    { opacity: 0, scale: 0.92 },
                    { opacity: 1, scale: 1, duration: 1.1, ease: 'power2.out', stagger: 0.08 },
                    0.2,
                );
            }
            riseCopy([kickerEl, titleEl], 0.28, 40);
            const royalMsg = section.querySelector<HTMLElement>('.site-hero__royal-message');
            const royalEvent = section.querySelector<HTMLElement>('.site-hero__royal-event');
            riseCopy([royalMsg, royalEvent, ctaEl], 0.48, 28);
            break;
        }
        case 'cinema':
        default: {
            // Full-bleed photo only — never clip the stage (that flashed empty black
            // above/below the image while the intro held the entrance at progress 0).
            void stage;
            tl.fromTo(
                media,
                { scale: compact ? 1.1 : 1.18 },
                { scale: 1, duration: 2.55, ease: 'power2.out' },
                0,
            );
            if (wash) {
                tl.fromTo(wash, { opacity: 0.55 }, { opacity: 1, duration: 1.35, ease: 'power1.out' }, 0);
            }
            if (fx) {
                tl.fromTo(
                    fx,
                    { opacity: 0, scale: 1.1 },
                    { opacity: 1, scale: 1, duration: 1.55, ease: 'power2.out' },
                    0.12,
                );
            }
            if (kickerEl) {
                tl.fromTo(
                    kickerEl,
                    { y: 28, opacity: 0 },
                    { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out' },
                    0.22,
                );
            }
            if (titleEl) {
                tl.fromTo(
                    titleEl,
                    { y: 52, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
                    { y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'power3.out' },
                    0.34,
                );
            }
            riseCopy([...support, ctaEl], 0.52, 40);
            break;
        }
    }
}

export function SiteHeroSection({
    styleId,
    sectionId = 'gh-home',
    heroSrc,
    alt,
    desktop = false,
    framed = false,
    kicker,
    title,
    message,
    eventLine,
    allowRsvp,
    onRsvp,
    onGuests,
    heroRef,
    mediaStyle,
    extras,
    className,
}: SiteHeroSectionProps) {
    const style = resolveHeroStyleId(styleId);
    const sectionRef = useRef<HTMLElement>(null);
    const mediaRef = useRef<HTMLImageElement>(null);
    const particlesRef = useRef<HTMLCanvasElement>(null);
    const seaRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (style !== 'royal') {
            return;
        }
        const canvas = particlesRef.current;
        if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        type Spark = {
            x: number;
            y: number;
            radius: number;
            speedY: number;
            speedX: number;
            alpha: number;
            pulse: number;
        };

        let sparks: Spark[] = [];
        let frame = 0;
        let alive = true;

        const resize = () => {
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        sparks = Array.from({ length: 32 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            radius: Math.random() * 2.2 + 0.7,
            speedY: -(Math.random() * 0.42 + 0.14),
            speedX: (Math.random() - 0.5) * 0.38,
            alpha: Math.random() * 0.65 + 0.25,
            pulse: Math.random() * Math.PI * 2,
        }));

        const draw = () => {
            if (!alive) {
                return;
            }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            sparks.forEach((p) => {
                p.x += p.speedX + Math.sin(p.pulse) * 0.18;
                p.y += p.speedY;
                p.pulse += 0.025;
                if (p.y < -12) {
                    p.y = canvas.height + 12;
                }
                if (p.x < -12) {
                    p.x = canvas.width + 12;
                }
                if (p.x > canvas.width + 12) {
                    p.x = -12;
                }
                const a = Math.max(0.12, Math.min(0.92, p.alpha + Math.sin(p.pulse) * 0.22));
                const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 3);
                grad.addColorStop(0, `rgba(255, 240, 184, ${a})`);
                grad.addColorStop(0.5, `rgba(212, 175, 55, ${a * 0.5})`);
                grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius * 3, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
            });
            frame = window.requestAnimationFrame(draw);
        };
        frame = window.requestAnimationFrame(draw);

        return () => {
            alive = false;
            window.cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
        };
    }, [style]);

    useEffect(() => {
        if (style !== 'beachgold' && style !== 'beachdawn') {
            return;
        }
        const canvas = seaRef.current;
        if (!canvas) {
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const glints = createHeroGlints(style);
        let alive = true;
        let raf = 0;
        let width = 1;
        let height = 1;
        const startedAt = performance.now();

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const nextW = Math.floor(width * dpr);
            const nextH = Math.floor(height * dpr);
            if (canvas.width !== nextW || canvas.height !== nextH) {
                canvas.width = nextW;
                canvas.height = nextH;
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
        observer?.observe(canvas);

        const draw = (timestamp: number) => {
            if (!alive) {
                return;
            }
            if (style === 'beachdawn') {
                const sun = reduced ? 0.72 : dawnSunProgress(timestamp - startedAt);
                drawDawnHeroSea(ctx, width, height, timestamp, glints, sun);
            } else {
                drawGoldenHourHeroSea(ctx, width, height, timestamp, glints);
            }
            if (!reduced) {
                raf = window.requestAnimationFrame(draw);
            }
        };

        if (reduced) {
            draw(startedAt);
        } else {
            raf = window.requestAnimationFrame(draw);
        }

        return () => {
            alive = false;
            window.cancelAnimationFrame(raf);
            observer?.disconnect();
        };
    }, [style]);

    useLayoutEffect(() => {
        const section = sectionRef.current;
        const media = mediaRef.current;
        if (!section || !media) {
            return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        gsap.registerPlugin(ScrollTrigger);
        section.classList.add('site-hero--choreographed');
        const copy = section.querySelector<HTMLElement>('.site-hero__copy');
        const stage = section.querySelector<HTMLElement>('.site-hero__stage');
        const scroller = scrollParent(section);
        const compact = window.matchMedia('(max-width: 767px)').matches && !desktop;

        let entrance: gsap.core.Timeline | null = null;
        let handoffTimer = 0;
        const playEntrance = () => {
            window.clearTimeout(handoffTimer);
            // Sync with intro zoom-out settle (~invite-site-reveal 0.92s) — start mid-handoff.
            const delay = document.querySelector('.invitation-intro, .invite-site-reveal') ? 280 : 0;
            handoffTimer = window.setTimeout(() => {
                entrance?.restart();
            }, delay);
        };
        const holdEntrance = () => {
            window.clearTimeout(handoffTimer);
            entrance?.pause(0);
        };

        const ctx = gsap.context(() => {
            // Guaranteed full-bleed frame — kills HMR / prior clip-path letterbox leftovers.
            if (stage) {
                gsap.set(stage, { clearProps: 'clipPath' });
            }
            gsap.set(media, { clearProps: 'clipPath' });

            entrance = gsap.timeline({ paused: true });
            buildHeroEntrance(entrance, { style, section, media, stage, copy, compact });

            if (document.querySelector('.invitation-intro')) {
                holdEntrance();
            } else {
                playEntrance();
            }
            window.addEventListener('invite-intro-started', holdEntrance);
            window.addEventListener('invite-intro-opened', playEntrance);

            gsap.to(media, {
                y: () => section.offsetHeight * (compact ? 0.08 : 0.28),
                ease: 'none',
                scrollTrigger: {
                    trigger: section,
                    scroller: scroller ?? undefined,
                    start: 'top top',
                    end: 'bottom top',
                    scrub: true,
                },
            });

            if (copy) {
                gsap.to(copy, {
                    y: compact ? -48 : -90,
                    opacity: 0,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: section,
                        scroller: scroller ?? undefined,
                        start: 'top top',
                        end: 'bottom top',
                        scrub: true,
                    },
                });
            }

            // Hard-clear any leftover stage clip from older builds / HMR.
            if (stage) {
                gsap.set(stage, { clearProps: 'clipPath' });
            }
        }, section);

        return () => {
            window.clearTimeout(handoffTimer);
            window.removeEventListener('invite-intro-started', holdEntrance);
            window.removeEventListener('invite-intro-opened', playEntrance);
            section.classList.remove('site-hero--choreographed');
            ctx.revert();
        };
    }, [heroSrc, style, framed, desktop]);

    return (
        <section
            ref={sectionRef}
            id={sectionId}
            className={cn(
                'site-hero relative z-[2] w-full bg-[#0c0a09]',
                `site-hero--${style}`,
                desktop && 'site-hero--desktop',
                framed && 'site-hero--framed',
                className,
            )}
        >
            <div className="site-hero__stage relative overflow-hidden">
                <div
                    aria-hidden
                    className={cn(
                        'site-hero__spacer block w-full',
                        desktop ? 'aspect-[16/9]' : 'aspect-[9/16]',
                        !framed && (desktop ? 'min-h-[min(72vh,42rem)]' : 'min-h-[100svh]'),
                    )}
                />
                <div
                    className={cn(
                        'site-hero__media-frame absolute inset-x-0 overflow-hidden',
                        desktop ? '-top-[8%] h-[116%]' : 'inset-y-0 h-full',
                    )}
                >
                    <img
                        ref={(node) => {
                            mediaRef.current = node;
                            if (typeof heroRef === 'function') {
                                heroRef(node);
                            } else if (heroRef && 'current' in heroRef) {
                                (heroRef as { current: HTMLImageElement | null }).current = node;
                            }
                        }}
                        key={heroSrc}
                        src={heroSrc}
                        alt={alt}
                        draggable={false}
                        decoding="sync"
                        className={cn(
                            'site-hero__media h-full w-full origin-center object-cover select-none',
                            style === 'royal' && 'site-hero__media--ken',
                            (style === 'beachgold' || style === 'beachdawn') && 'site-hero__media--horizon',
                        )}
                        style={mediaStyle}
                    />
                </div>
                {style === 'beachgold' || style === 'beachdawn' ? (
                    <>
                        <canvas
                            ref={seaRef}
                            className={cn(
                                'site-hero__sea pointer-events-none absolute inset-0 z-[1] h-full w-full',
                                style === 'beachdawn' && 'site-hero__sea--dawn',
                            )}
                            aria-hidden
                        />
                        <div
                            className={cn(
                                'site-hero__water-shimmer pointer-events-none absolute inset-0 z-[1]',
                                style === 'beachdawn' && 'site-hero__water-shimmer--dawn',
                            )}
                            aria-hidden
                        />
                    </>
                ) : null}
                <div
                    className={cn(
                        'site-hero__wash pointer-events-none absolute inset-0',
                        (style === 'beachgold' || style === 'beachdawn') && 'z-[2]',
                    )}
                    aria-hidden
                />
                <div className="site-hero__fx pointer-events-none absolute inset-0" aria-hidden />
                {style === 'beachgold' || style === 'beachdawn' ? (
                    <svg
                        className={cn(
                            'site-hero__foliage pointer-events-none absolute z-[3]',
                            style === 'beachdawn' && 'site-hero__foliage--dawn',
                        )}
                        viewBox="0 0 1440 140"
                        preserveAspectRatio="none"
                        aria-hidden
                    >
                        <path
                            d="M0,108 Q380,78 760,104 T1440,88 L1440,140 L0,140 Z"
                            fill={style === 'beachdawn' ? 'rgba(235, 224, 206, 0.85)' : 'rgba(7, 25, 35, 0.78)'}
                        />
                    </svg>
                ) : null}
                {style === 'royal' ? (
                    <>
                        <canvas
                            ref={particlesRef}
                            className="site-hero__royal-particles pointer-events-none absolute inset-0 z-[1] h-full w-full"
                            aria-hidden
                        />
                        <svg
                            className="site-hero__filigree site-hero__filigree--tl pointer-events-none absolute top-16 left-6 z-[2] hidden h-20 w-20 text-[#d4af37]/40 sm:block"
                            viewBox="0 0 100 100"
                            fill="none"
                            aria-hidden
                        >
                            <path d="M4 96 V24 C4 12 12 4 24 4 H96" stroke="currentColor" strokeWidth="1" />
                            <circle cx="20" cy="20" r="2.5" fill="currentColor" />
                        </svg>
                        <svg
                            className="site-hero__filigree site-hero__filigree--tr pointer-events-none absolute top-16 right-6 z-[2] hidden h-20 w-20 rotate-90 text-[#d4af37]/40 sm:block"
                            viewBox="0 0 100 100"
                            fill="none"
                            aria-hidden
                        >
                            <path d="M4 96 V24 C4 12 12 4 24 4 H96" stroke="currentColor" strokeWidth="1" />
                            <circle cx="20" cy="20" r="2.5" fill="currentColor" />
                        </svg>
                    </>
                ) : null}
                {style === 'ember' ? (
                    <div className="site-hero__embers pointer-events-none absolute inset-0" aria-hidden>
                        <span /><span /><span /><span /><span /><span />
                    </div>
                ) : null}
                <HeroCopy
                    style={style}
                    desktop={desktop}
                    kicker={kicker}
                    title={title}
                    message={message}
                    eventLine={eventLine}
                    extras={extras}
                    allowRsvp={allowRsvp}
                    onRsvp={onRsvp}
                    onGuests={onGuests}
                />
            </div>
        </section>
    );
}

/** Compact layout thumbnail for the editor style picker. */
export function HeroStyleThumb({ styleId, active }: { styleId: HeroStyleId; active?: boolean }) {
    return (
        <div
            className={cn(
                'site-hero-thumb relative h-[7.25rem] w-full overflow-hidden rounded-xl ring-1',
                `site-hero-thumb--${styleId}`,
                active ? 'ring-zinc-950/25' : 'ring-zinc-950/10',
            )}
            aria-hidden
        >
            <div className="site-hero-thumb__photo absolute inset-0" />
            <div className="site-hero-thumb__wash absolute inset-0" />
            {styleId === 'atelier' ? <div className="site-hero-thumb__frame absolute inset-3" /> : null}
            {styleId === 'veil' ? <div className="site-hero-thumb__veil absolute inset-x-2 top-1/2 h-[42%] -translate-y-1/2" /> : null}
            {styleId === 'horizon' ? <div className="site-hero-thumb__rule absolute inset-x-4 bottom-[38%]" /> : null}
            {styleId === 'prism' || styleId === 'mirage' ? <div className="site-hero-thumb__beam absolute inset-0" /> : null}
            {styleId === 'sonnet' ? <div className="site-hero-thumb__side absolute top-3 bottom-3 left-2 w-px bg-white/50" /> : null}
            {styleId === 'folio' ? <div className="site-hero-thumb__folio absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" /> : null}
            {styleId === 'royal' ? (
                <>
                    <div className="site-hero-thumb__royal-vignette absolute inset-0" />
                    <span className="site-hero-thumb__royal-corner absolute top-2 left-2 h-4 w-4 border-t border-l border-[#d4af37]/55" />
                    <span className="site-hero-thumb__royal-corner absolute top-2 right-2 h-4 w-4 border-t border-r border-[#d4af37]/55" />
                </>
            ) : null}
            {styleId === 'beachgold' || styleId === 'beachdawn' ? (
                <>
                    <span
                        className={cn(
                            'site-hero-thumb__sun absolute h-2.5 w-2.5 rounded-full',
                            styleId === 'beachdawn' ? 'top-3 left-[34%] bg-slate-100/85' : 'top-4 left-1/2 -translate-x-1/2 bg-[#fff6e0]',
                        )}
                    />
                    <span
                        className={cn(
                            'site-hero-thumb__shore absolute inset-x-0 bottom-0 h-3',
                            styleId === 'beachdawn' && 'site-hero-thumb__shore--dawn',
                        )}
                    />
                </>
            ) : null}
            <div
                className={cn(
                    'site-hero-thumb__type absolute inset-x-0 flex flex-col px-3',
                    styleId === 'horizon' || styleId === 'folio' ? 'bottom-3 items-start' : 'top-1/2 -translate-y-1/2 items-center',
                    (styleId === 'prism' || styleId === 'mirage') && 'items-start pl-4',
                    styleId === 'cascade' && 'gap-0.5',
                )}
            >
                <span className="h-1 w-8 rounded-full bg-white/55" />
                <span className="mt-1.5 h-2 w-16 rounded-full bg-white/85" />
                <span className="mt-1 h-1.5 w-12 rounded-full bg-white/70" />
                <span className="mt-2 h-1 w-10 rounded-full bg-white/40" />
            </div>
        </div>
    );
}
