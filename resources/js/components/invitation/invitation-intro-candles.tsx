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

export const CANDLES_OPEN_MS = 2850;
export const CANDLES_REVEAL_MS = 680;

const HINT = 'Tap the aisle — walk toward the light';

const CORRIDOR = [
    { depth: 0.18, scale: 1.08, y: 18 },
    { depth: 0.32, scale: 0.86, y: 8 },
    { depth: 0.46, scale: 0.7, y: 0 },
    { depth: 0.6, scale: 0.56, y: -6 },
    { depth: 0.74, scale: 0.44, y: -11 },
    { depth: 0.88, scale: 0.34, y: -15 },
] as const;

export function InvitationIntroCandlesFx({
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
    const aisleRef = useRef<HTMLDivElement>(null);
    const plaqueRef = useRef<HTMLDivElement>(null);
    const bloomRef = useRef<HTMLDivElement>(null);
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
        const pairs = root.querySelectorAll<HTMLElement>('[data-candle-pair]');
        const ctx = gsap.context(() => {
            gsap.set(aisleRef.current, { opacity: 0, scale: 0.92, force3D: true });
            gsap.set(pairs, { opacity: 0, y: 28, force3D: true });
            gsap.set(plaqueRef.current, { opacity: 0, y: 24, force3D: true });
            gsap.set(bloomRef.current, { opacity: 0, scale: 0.4, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set(aisleRef.current, { opacity: 1, scale: 1 });
                gsap.set(pairs, { opacity: 1, y: 0 });
                gsap.set(plaqueRef.current, { opacity: 1, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(aisleRef.current, { opacity: 1, scale: 1, duration: 1.2 }, 0)
                .to(pairs, { opacity: 1, y: 0, duration: 0.95, stagger: 0.08 }, 0.12)
                .to(plaqueRef.current, { opacity: 1, y: 0, duration: 0.9 }, 0.45);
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
        const pairs = root.querySelectorAll<HTMLElement>('[data-candle-pair]');
        const ctx = gsap.context(() => {
            if (cinematicReducedMotion()) {
                gsap.to(root, { opacity: 0, duration: 0.35 });
                return;
            }
            const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', force3D: true } });
            timelineRef.current = tl;
            tl.to(bloomRef.current, { opacity: 1, scale: 1.8, duration: 1.05 }, 0)
                .to(aisleRef.current, { scale: 1.42, duration: 1.45 }, 0.05)
                .to(pairs, {
                    x: (i) => (i % 2 === 0 ? -48 : 48),
                    opacity: 0.15,
                    duration: 1.15,
                    stagger: 0.05,
                }, 0.12)
                .to(plaqueRef.current, { opacity: 0, y: -20, duration: 0.7 }, 0.22)
                .to(root, { clipPath: 'inset(0% 46% 0% 46%)', opacity: 0, duration: 1.2 }, 0.85);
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
                'invitation-intro-candles absolute inset-0',
                opening && 'invitation-intro-candles--opening',
                compact && 'invitation-intro-candles--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Candle corridor invitation entrance"
            style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div className="invitation-intro-candles-nave" aria-hidden />
            <div className="invitation-intro-candles-vault" aria-hidden />
            <div className="invitation-intro-candles-floor" aria-hidden />
            <div ref={bloomRef} className="invitation-intro-candles-bloom" aria-hidden />

            <div ref={aisleRef} className="invitation-intro-candles-aisle">
                {CORRIDOR.map((row, index) => (
                    <div
                        key={row.depth}
                        className="invitation-intro-candles-slot"
                        style={{
                            transform: `translate3d(0, ${row.y}%, 0) scale(${row.scale})`,
                            zIndex: CORRIDOR.length - index,
                        }}
                    >
                        <div data-candle-pair className="invitation-intro-candles-pair">
                            <span className="invitation-intro-candles-candle invitation-intro-candles-candle--left">
                                <span className="invitation-intro-candles-flame" />
                                <span className="invitation-intro-candles-wax" />
                                <span className="invitation-intro-candles-cup" />
                            </span>
                            <span className="invitation-intro-candles-candle invitation-intro-candles-candle--right">
                                <span className="invitation-intro-candles-flame" />
                                <span className="invitation-intro-candles-wax" />
                                <span className="invitation-intro-candles-cup" />
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div ref={plaqueRef} className="invitation-intro-candles-plaque">
                <p className="invitation-intro-candles-kicker">{content.ceremonyLine || 'Walk with us'}</p>
                <p className="invitation-intro-candles-mark">{mark}</p>
                <h2 className="invitation-intro-candles-hosts">{hosts}</h2>
                {date ? <p className="invitation-intro-candles-date">{date}</p> : null}
                {place ? <p className="invitation-intro-candles-place">{place}</p> : null}
                {!compact ? (
                    <button
                        type="button"
                        className="invitation-intro-candles-cta"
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
                        Enter
                    </button>
                ) : null}
                {!compact ? <p className="invitation-intro-candles-hint">{HINT}</p> : null}
            </div>
        </div>
    );
}
