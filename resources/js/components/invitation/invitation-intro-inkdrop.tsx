import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

export const INKDROP_OPEN_MS = 2500;
export const INKDROP_REVEAL_MS = 620;

const HINT = 'Tap the ink — let the page open';

function editorialMark(initials?: string | null): string {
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
    return compact;
}

export function InvitationIntroInkdropFx({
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
    const blotRef = useRef<HTMLDivElement>(null);
    const ringRefs = useRef<Array<HTMLSpanElement | null>>([]);
    const namesRef = useRef<HTMLDivElement>(null);
    const ruleRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const mark = editorialMark(content.initials);
    const hosts = (content.hostsLine || '').trim() || mark;
    const date = (content.dateLongLine || content.dateLine || '').trim();
    const place = (content.placeLine || '').trim();

    useEffect(() => {
        const root = rootRef.current;
        const blot = blotRef.current;
        if (!root || !blot) {
            return;
        }

        const rings = ringRefs.current.filter(Boolean);
        const ctx = gsap.context(() => {
            gsap.set(blot, { scale: 0.12, opacity: 0, force3D: true });
            gsap.set(rings, { scale: 0.35, opacity: 0, force3D: true });
            gsap.set(namesRef.current, { opacity: 0, y: 28, clipPath: 'inset(0 0 100% 0)', force3D: true });
            gsap.set(ruleRef.current, { scaleX: 0, opacity: 0, force3D: true });
            gsap.set(root.querySelectorAll('[data-ink-meta]'), { opacity: 0, y: 14, force3D: true });

            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                gsap.set(blot, { scale: 1, opacity: 1 });
                gsap.set(rings, { scale: 1, opacity: 0.55 });
                gsap.set(namesRef.current, { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' });
                gsap.set(ruleRef.current, { scaleX: 1, opacity: 1 });
                gsap.set(root.querySelectorAll('[data-ink-meta]'), { opacity: 1, y: 0 });
                return;
            }

            const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
            tl.to(blot, { opacity: 1, scale: 1, duration: 1.2 }, 0)
                .to(
                    rings,
                    {
                        opacity: (i) => 0.58 - i * 0.13,
                        scale: 1,
                        duration: 1.35,
                        stagger: 0.14,
                        force3D: true,
                    },
                    0.12,
                )
                .to(
                    namesRef.current,
                    {
                        opacity: 1,
                        y: 0,
                        clipPath: 'inset(0 0 0% 0)',
                        duration: 1.05,
                    },
                    0.48,
                )
                .to(ruleRef.current, { scaleX: 1, opacity: 1, duration: 0.7 }, 0.75)
                .to(root.querySelectorAll('[data-ink-meta]'), { opacity: 1, y: 0, duration: 0.75, stagger: 0.09 }, 0.7);
        }, root);

        return () => ctx.revert();
    }, [content.hostsLine, content.initials]);

    useEffect(() => {
        if (!opening) {
            timelineRef.current?.kill();
            timelineRef.current = null;
            return;
        }

        const root = rootRef.current;
        if (!root) {
            return;
        }

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const ctx = gsap.context(() => {
            if (reduced) {
                gsap.to(root, { opacity: 0, duration: 0.35 });
                return;
            }

            const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', force3D: true } });
            timelineRef.current = tl;
            tl.to(blotRef.current, { scale: 3.6, opacity: 0.12, duration: 1.2 }, 0)
                .to(ringRefs.current.filter(Boolean), { scale: 2.6, opacity: 0, duration: 1.05, stagger: 0.05 }, 0.08)
                .to(namesRef.current, { opacity: 0, y: -28, duration: 0.75 }, 0.28)
                .to(ruleRef.current, { opacity: 0, duration: 0.45 }, 0.3)
                .to(
                    root,
                    {
                        clipPath: 'inset(0 0 0 100%)',
                        opacity: 0,
                        duration: 1.2,
                    },
                    0.55,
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
                'invitation-intro-inkdrop absolute inset-0',
                opening && 'invitation-intro-inkdrop--opening',
                compact && 'invitation-intro-inkdrop--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Ink drop editorial invitation entrance"
            style={{ clipPath: 'inset(0 0 0 0)' }}
        >
            <div className="invitation-intro-inkdrop-linen" aria-hidden />
            <div className="invitation-intro-inkdrop-fiber" aria-hidden />
            <div className="invitation-intro-inkdrop-margin" aria-hidden />
            <div className="invitation-intro-inkdrop-shadow" aria-hidden />
            <div className="invitation-intro-inkdrop-splatter" aria-hidden />

            <div className="invitation-intro-inkdrop-stage">
                {[0, 1, 2].map((index) => (
                    <span
                        key={index}
                        ref={(node) => {
                            ringRefs.current[index] = node;
                        }}
                        className={`invitation-intro-inkdrop-ring invitation-intro-inkdrop-ring--${index}`}
                        aria-hidden
                    />
                ))}

                {compact ? (
                    <span className="invitation-intro-inkdrop-blot" aria-hidden>
                        <span ref={blotRef} className="invitation-intro-inkdrop-blot-core" />
                    </span>
                ) : (
                    <button
                        type="button"
                        className="invitation-intro-inkdrop-blot"
                        aria-label={`${HINT}. ${hosts}`}
                        data-ripple="off"
                        disabled={opening}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (!opening) {
                                onOpen();
                            }
                        }}
                    >
                        <span ref={blotRef} className="invitation-intro-inkdrop-blot-core" aria-hidden />
                        <span className="invitation-intro-inkdrop-blot-cta">Open</span>
                    </button>
                )}
            </div>

            <div ref={namesRef} className="invitation-intro-inkdrop-names">
                <p className="invitation-intro-inkdrop-eyebrow" data-ink-meta>
                    {content.ceremonyLine || 'Together with their families'}
                </p>
                <h2 className="invitation-intro-inkdrop-hosts">{hosts}</h2>
                <div ref={ruleRef} className="invitation-intro-inkdrop-rule" aria-hidden />
                {date ? (
                    <p className="invitation-intro-inkdrop-date" data-ink-meta>
                        {date}
                    </p>
                ) : null}
                {place ? (
                    <p className="invitation-intro-inkdrop-place" data-ink-meta>
                        {place}
                    </p>
                ) : null}
            </div>

            {!compact ? (
                <p className="invitation-intro-inkdrop-hint" data-ink-meta>
                    {HINT}
                </p>
            ) : null}
        </div>
    );
}
