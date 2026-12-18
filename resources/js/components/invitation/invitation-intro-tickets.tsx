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

export const TICKETS_OPEN_MS = 2550;
export const TICKETS_REVEAL_MS = 580;

const HINT = 'Tap the stub — board the celebration';

export function InvitationIntroTicketsFx({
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
    const leftRef = useRef<HTMLDivElement>(null);
    const rightRef = useRef<HTMLDivElement>(null);
    const stampRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const mark = cinematicMonogram(content.initials);
    const hosts = cinematicHosts(content);
    const date = cinematicDate(content) || 'Save the date';
    const place = (content.placeLine || 'The venue').trim();
    const time = (content.timeLine || 'Boarding soon').trim();

    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const ctx = gsap.context(() => {
            gsap.set(leftRef.current, { opacity: 0, x: -80, rotate: -8, force3D: true });
            gsap.set(rightRef.current, { opacity: 0, x: 80, rotate: 8, force3D: true });
            gsap.set(stampRef.current, { opacity: 0, scale: 1.6, rotate: -18, force3D: true });
            gsap.set(copyRef.current, { opacity: 0, y: 16, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set([leftRef.current, rightRef.current], { opacity: 1, x: 0, rotate: 0 });
                gsap.set(stampRef.current, { opacity: 0.9, scale: 1, rotate: -12 });
                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(leftRef.current, { opacity: 1, x: 0, rotate: -1.5, duration: 1.05 }, 0.08)
                .to(rightRef.current, { opacity: 1, x: 0, rotate: 1.5, duration: 1.05 }, 0.16)
                .to(stampRef.current, { opacity: 0.92, scale: 1, rotate: -12, duration: 0.55, ease: 'power4.out' }, 0.72)
                .to(copyRef.current, { opacity: 1, y: 0, duration: 0.7 }, 0.78);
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
        const ctx = gsap.context(() => {
            if (cinematicReducedMotion()) {
                gsap.to(root, { opacity: 0, duration: 0.35 });
                return;
            }
            const tl = gsap.timeline({ defaults: { ease: 'power2.inOut', force3D: true } });
            timelineRef.current = tl;
            tl.to(stampRef.current, { opacity: 0, scale: 0.7, duration: 0.35 }, 0)
                .to(copyRef.current, { opacity: 0, duration: 0.3 }, 0.05)
                .to(leftRef.current, { x: '-118%', rotate: -14, duration: 1.05 }, 0.18)
                .to(rightRef.current, { x: '118%', rotate: 14, duration: 1.05 }, 0.18)
                .to(root, { clipPath: 'inset(48% 0% 48% 0%)', opacity: 0, duration: 0.95 }, 0.7);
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
                'invitation-intro-tickets absolute inset-0',
                opening && 'invitation-intro-tickets--opening',
                compact && 'invitation-intro-tickets--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Journey tickets invitation entrance"
            style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div className="invitation-intro-tickets-desk" aria-hidden />
            <div className="invitation-intro-tickets-map" aria-hidden />
            <div className="invitation-intro-tickets-grain" aria-hidden />

            <div className="invitation-intro-tickets-stack">
                <div ref={leftRef} className="invitation-intro-tickets-pass invitation-intro-tickets-pass--main">
                    <p className="invitation-intro-tickets-line">INVITATION AIR</p>
                    <p className="invitation-intro-tickets-route">
                        <span>YOU</span>
                        <span className="invitation-intro-tickets-dash" aria-hidden />
                        <span>{mark}</span>
                    </p>
                    <h2 className="invitation-intro-tickets-hosts">{hosts}</h2>
                    <div className="invitation-intro-tickets-meta">
                        <span>{date}</span>
                        <span>{place}</span>
                        <span>{time}</span>
                    </div>
                    <div ref={stampRef} className="invitation-intro-tickets-stamp" aria-hidden>
                        ADMIT
                        <em>ONE</em>
                    </div>
                </div>

                <div ref={rightRef} className="invitation-intro-tickets-pass invitation-intro-tickets-pass--stub">
                    <p className="invitation-intro-tickets-stub-kicker">GATE</p>
                    <p className="invitation-intro-tickets-stub-gate">A1</p>
                    <p className="invitation-intro-tickets-stub-seat">SEAT · FOREVER</p>
                    {!compact ? (
                        <button
                            type="button"
                            className="invitation-intro-tickets-cta"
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
                            Board
                        </button>
                    ) : (
                        <span className="invitation-intro-tickets-cta">{mark}</span>
                    )}
                </div>
            </div>

            <div ref={copyRef} className="invitation-intro-tickets-foot">
                <p>{content.ceremonyLine || 'Your seat is reserved'}</p>
                {!compact ? <p className="invitation-intro-tickets-hint">{HINT}</p> : null}
            </div>
        </div>
    );
}
