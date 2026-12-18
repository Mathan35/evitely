import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import {
    cinematicDate,
    cinematicHosts,
    cinematicMonogram,
    cinematicReducedMotion,
} from '@/lib/invitation-intro-cinematic';
import { cn } from '@/lib/utils';

export const LAKE_OPEN_MS = 2750;
export const LAKE_REVEAL_MS = 640;

const HINT = 'Tap the water — let the reflection rise';

export function InvitationIntroLakeFx({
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
    const skyRef = useRef<HTMLDivElement>(null);
    const waterRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const reflectRef = useRef<HTMLDivElement>(null);
    const rippleRefs = useRef<Array<HTMLSpanElement | null>>([]);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const mark = cinematicMonogram(content.initials);
    const hosts = cinematicHosts(content);
    const date = cinematicDate(content);
    const place = (content.placeLine || '').trim();

    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const ripples = rippleRefs.current.filter(Boolean);
        const ctx = gsap.context(() => {
            gsap.set(skyRef.current, { opacity: 0, force3D: true });
            gsap.set(waterRef.current, { opacity: 0, y: 18, force3D: true });
            gsap.set(copyRef.current, { opacity: 0, y: 16, force3D: true });
            gsap.set(reflectRef.current, { opacity: 0, y: -10, force3D: true });
            gsap.set(ripples, { opacity: 0, scale: 0.4, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set(skyRef.current, { opacity: 1 });
                gsap.set(waterRef.current, { opacity: 1, y: 0 });
                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                gsap.set(reflectRef.current, { opacity: 0.55, y: 0 });
                gsap.set(ripples, { opacity: 0.35, scale: 1 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(skyRef.current, { opacity: 1, duration: 1.15 }, 0)
                .to(waterRef.current, { opacity: 1, y: 0, duration: 1.1 }, 0.12)
                .to(copyRef.current, { opacity: 1, y: 0, duration: 0.9 }, 0.32)
                .to(reflectRef.current, { opacity: 0.58, y: 0, duration: 1 }, 0.42)
                .to(ripples, { opacity: 0.4, scale: 1, duration: 1.2, stagger: 0.18 }, 0.5);

            if (!compact) {
                gsap.to(ripples, {
                    scale: 1.18,
                    opacity: 0.12,
                    duration: 3.4,
                    stagger: 0.55,
                    repeat: -1,
                    yoyo: true,
                    ease: 'sine.inOut',
                    force3D: true,
                });
            }
        }, root);
        return () => ctx.revert();
    }, [compact, content.hostsLine, content.initials]);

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
        const ripples = rippleRefs.current.filter(Boolean);
        const ctx = gsap.context(() => {
            if (cinematicReducedMotion()) {
                gsap.to(root, { opacity: 0, duration: 0.35 });
                return;
            }
            const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', force3D: true } });
            timelineRef.current = tl;
            tl.to(ripples, { scale: 2.4, opacity: 0, duration: 0.9, stagger: 0.08 }, 0)
                .to(reflectRef.current, { y: -36, opacity: 0, duration: 0.85 }, 0.12)
                .to(copyRef.current, { y: -28, opacity: 0, duration: 0.7 }, 0.16)
                .to(waterRef.current, { y: '42%', opacity: 0, duration: 1.1 }, 0.28)
                .to(skyRef.current, { opacity: 0.2, scale: 1.08, duration: 1 }, 0.32)
                .to(root, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0, duration: 1.05 }, 0.78);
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
                'invitation-intro-lake absolute inset-0',
                opening && 'invitation-intro-lake--opening',
                compact && 'invitation-intro-lake--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Mirror lake invitation entrance"
            style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div ref={skyRef} className="invitation-intro-lake-sky" aria-hidden />
            <div className="invitation-intro-lake-moon" aria-hidden />
            <div className="invitation-intro-lake-mist" aria-hidden />

            <div ref={copyRef} className="invitation-intro-lake-copy">
                <p className="invitation-intro-lake-kicker">{content.ceremonyLine || 'Still water, sure hearts'}</p>
                <h2 className="invitation-intro-lake-hosts">{hosts}</h2>
                <p className="invitation-intro-lake-mark">{mark}</p>
                {date ? <p className="invitation-intro-lake-date">{date}</p> : null}
                {place ? <p className="invitation-intro-lake-place">{place}</p> : null}
            </div>

            <div ref={waterRef} className="invitation-intro-lake-water">
                <div className="invitation-intro-lake-sheen" aria-hidden />
                {[0, 1, 2].map((index) => (
                    <span
                        key={index}
                        ref={(node) => {
                            rippleRefs.current[index] = node;
                        }}
                        className={`invitation-intro-lake-ripple invitation-intro-lake-ripple--${index}`}
                        aria-hidden
                    />
                ))}
                <div ref={reflectRef} className="invitation-intro-lake-reflect" aria-hidden>
                    <p>{hosts}</p>
                    <span>{mark}</span>
                </div>
                {!compact ? (
                    <button
                        type="button"
                        className="invitation-intro-lake-cta"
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
                        Rise
                    </button>
                ) : null}
            </div>

            {!compact ? <p className="invitation-intro-lake-hint">{HINT}</p> : null}
        </div>
    );
}
