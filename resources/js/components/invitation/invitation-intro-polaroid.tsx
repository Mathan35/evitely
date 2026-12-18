import gsap from 'gsap';
import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

export const POLAROID_OPEN_MS = 2650;
export const POLAROID_REVEAL_MS = 680;

const HINT = 'Tap the stack — open the memory';

const FRAME_TONES = [
    {
        ink: '#2a211c',
        wash: '#c4a484',
        accent: '#8b5a3c',
        motif: 'ceremony',
    },
    {
        ink: '#1c2428',
        wash: '#9eb6c4',
        accent: '#5a7a8a',
        motif: 'portraits',
    },
    {
        ink: '#241820',
        wash: '#d4a0b0',
        accent: '#9a5a6e',
        motif: 'forever',
    },
    {
        ink: '#1e261c',
        wash: '#b5c49a',
        accent: '#6a7a4a',
        motif: 'reception',
    },
    {
        ink: '#261f16',
        wash: '#e0c08a',
        accent: '#a87838',
        motif: 'golden',
    },
] as const;

function initialsMark(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    if (!compact) {
        return '·';
    }
    if (compact.includes('&')) {
        return compact.replace(/&/g, ' & ');
    }
    if (compact.length === 2) {
        return `${compact[0]} & ${compact[1]}`;
    }
    return compact.slice(0, 5);
}

export function InvitationIntroPolaroidFx({
    content,
    opening,
    compact,
    onOpen,
}: {
    content: InvitationIntroContent;
    opening: boolean;
    compact?: boolean;
    onOpen: () => void;
}) {
    const rootRef = useRef<HTMLDivElement>(null);
    const stackRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const mark = initialsMark(content.initials);
    const hosts = (content.hostsLine || '').trim();
    const date = (content.dateLongLine || content.dateLine || '').trim();
    const place = (content.placeLine || '').trim();
    const caption = [hosts || mark, date].filter(Boolean).join(' · ');

    const frames = useMemo(
        () =>
            FRAME_TONES.map((tone, index) => ({
                id: `frame-${index}`,
                ...tone,
                rotate: [-16, -7, 1.5, 10, 18][index],
                y: [22, 10, 0, 12, 26][index],
                x: [-34, -14, 0, 16, 36][index],
                // Hero monogram card stays on top so taps hit the open control.
                z: index === 2 ? 12 : index + 1,
                label:
                    index === 2
                        ? caption || 'Save the date'
                        : ['Ceremony', 'Portraits', 'Golden hour', 'Reception', 'Forever'][index],
                stamp: ['01', '02', '03', '04', '05'][index],
            })),
        [caption],
    );

    useEffect(() => {
        const root = rootRef.current;
        const stack = stackRef.current;
        if (!root || !stack) {
            return;
        }

        const cards = stack.querySelectorAll<HTMLElement>('[data-polaroid-card]');
        const ctx = gsap.context(() => {
            gsap.set(cards, {
                opacity: 0,
                y: 96,
                rotate: (i) => (frames[i]?.rotate || 0) + 22,
                scale: 0.86,
                force3D: true,
            });
            gsap.set(root.querySelectorAll('[data-polaroid-meta]'), { opacity: 0, y: 18, force3D: true });

            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                gsap.set(cards, {
                    opacity: 1,
                    y: (i) => frames[i]?.y || 0,
                    x: (i) => frames[i]?.x || 0,
                    rotate: (i) => frames[i]?.rotate || 0,
                    scale: 1,
                });
                gsap.set(root.querySelectorAll('[data-polaroid-meta]'), { opacity: 1, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(cards, {
                    opacity: 1,
                    y: (i) => frames[i]?.y || 0,
                    x: (i) => frames[i]?.x || 0,
                    rotate: (i) => frames[i]?.rotate || 0,
                    scale: 1,
                    duration: 1.15,
                    stagger: 0.1,
                    force3D: true,
                })
                .to(root.querySelectorAll('[data-polaroid-meta]'), { opacity: 1, y: 0, duration: 0.75, stagger: 0.08 }, 0.55);
        }, root);

        return () => ctx.revert();
    }, [frames]);

    useEffect(() => {
        if (!opening) {
            timelineRef.current?.kill();
            timelineRef.current = null;
            return;
        }

        const root = rootRef.current;
        const stack = stackRef.current;
        if (!root || !stack) {
            return;
        }

        const cards = stack.querySelectorAll<HTMLElement>('[data-polaroid-card]');
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const ctx = gsap.context(() => {
            if (reduced) {
                gsap.to(root, { opacity: 0, duration: 0.35 });
                return;
            }

            const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', force3D: true } });
            timelineRef.current = tl;
            tl.to(cards, {
                x: (i) => (i - 2) * 155,
                y: (i) => (i % 2 === 0 ? -52 : 58),
                rotate: (i) => (i - 2) * 20,
                scale: 1.08,
                duration: 0.9,
                stagger: 0.045,
            })
                .to(cards, { opacity: 0, scale: 1.28, duration: 0.9, stagger: 0.05 }, 0.55)
                .to(
                    root,
                    {
                        clipPath: 'inset(0% 0% 100% 0%)',
                        opacity: 0,
                        duration: 1.1,
                    },
                    0.95,
                );
        }, root);

        return () => {
            timelineRef.current?.kill();
            timelineRef.current = null;
            ctx.revert();
        };
    }, [opening]);

    return (
        <div
            ref={rootRef}
            className={cn(
                'invitation-intro-polaroid absolute inset-0',
                opening && 'invitation-intro-polaroid--opening',
                compact && 'invitation-intro-polaroid--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Polaroid stack invitation entrance"
            style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div className="invitation-intro-polaroid-room" aria-hidden />
            <div className="invitation-intro-polaroid-wash" aria-hidden />
            <div className="invitation-intro-polaroid-grain" aria-hidden />
            <div className="invitation-intro-polaroid-glow" aria-hidden />
            <div className="invitation-intro-polaroid-leak invitation-intro-polaroid-leak--a" aria-hidden />
            <div className="invitation-intro-polaroid-leak invitation-intro-polaroid-leak--b" aria-hidden />

            <div className="invitation-intro-polaroid-meta" data-polaroid-meta>
                <p className="invitation-intro-polaroid-kicker">{content.ceremonyLine || 'Memories before forever'}</p>
                {hosts ? <h2 className="invitation-intro-polaroid-hosts">{hosts}</h2> : null}
                {place ? <p className="invitation-intro-polaroid-place">{place}</p> : null}
            </div>

            <div ref={stackRef} className="invitation-intro-polaroid-stack">
                {frames.map((frame, index) => {
                    const isHero = index === 2;
                    const body = (
                        <>
                            <span
                                className={cn(
                                    'invitation-intro-polaroid-photo',
                                    `invitation-intro-polaroid-photo--${frame.motif}`,
                                )}
                                style={
                                    {
                                        ['--polaroid-ink' as string]: frame.ink,
                                        ['--polaroid-wash' as string]: frame.wash,
                                        ['--polaroid-accent' as string]: frame.accent,
                                    } as CSSProperties
                                }
                                aria-hidden
                            >
                                <span className="invitation-intro-polaroid-photo-orb" />
                                <span className="invitation-intro-polaroid-photo-mark">{isHero ? mark : '✦'}</span>
                                <span className="invitation-intro-polaroid-photo-sheen" />
                                <span className="invitation-intro-polaroid-photo-stamp">{frame.stamp}</span>
                            </span>
                            <span className="invitation-intro-polaroid-caption">{frame.label}</span>
                        </>
                    );

                    if (isHero && !compact) {
                        return (
                            <button
                                key={frame.id}
                                type="button"
                                data-polaroid-card
                                className="invitation-intro-polaroid-card invitation-intro-polaroid-card--hero"
                                style={{ zIndex: frame.z }}
                                aria-label={`${HINT}. ${caption || mark}`}
                                data-ripple="off"
                                disabled={opening}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    if (!opening) {
                                        onOpen();
                                    }
                                }}
                            >
                                {body}
                            </button>
                        );
                    }

                    return (
                        <div
                            key={frame.id}
                            data-polaroid-card
                            className={cn(
                                'invitation-intro-polaroid-card',
                                isHero && 'invitation-intro-polaroid-card--hero',
                            )}
                            style={{ zIndex: frame.z, pointerEvents: 'none' }}
                            aria-hidden
                        >
                            {body}
                        </div>
                    );
                })}
            </div>

            {!compact ? (
                <p className="invitation-intro-polaroid-hint" data-polaroid-meta>
                    {HINT}
                </p>
            ) : null}
        </div>
    );
}
