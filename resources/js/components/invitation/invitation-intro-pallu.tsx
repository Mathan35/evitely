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

export const PALLU_OPEN_MS = 2650;
export const PALLU_REVEAL_MS = 620;

const HINT = 'Tap the silk — lift the pallu';

export function InvitationIntroPalluFx({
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
    const clothRef = useRef<HTMLDivElement>(null);
    const foldRef = useRef<HTMLDivElement>(null);
    const zariRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const mark = cinematicMonogram(content.initials);
    const hosts = cinematicHosts(content);
    const date = cinematicDate(content);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const ctx = gsap.context(() => {
            gsap.set(clothRef.current, { x: '-118%', rotate: -8, force3D: true });
            gsap.set(foldRef.current, { x: '-90%', opacity: 0.4, force3D: true });
            gsap.set(zariRef.current, { scaleX: 0, opacity: 0, force3D: true });
            gsap.set(copyRef.current, { opacity: 0, y: 22, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set(clothRef.current, { x: '0%', rotate: 0 });
                gsap.set(foldRef.current, { x: '0%', opacity: 1 });
                gsap.set(zariRef.current, { scaleX: 1, opacity: 1 });
                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(clothRef.current, { x: '0%', rotate: 0, duration: 1.25 }, 0)
                .to(foldRef.current, { x: '0%', opacity: 1, duration: 1.15 }, 0.08)
                .to(zariRef.current, { scaleX: 1, opacity: 1, duration: 0.8 }, 0.55)
                .to(copyRef.current, { opacity: 1, y: 0, duration: 0.85 }, 0.62);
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
            tl.to(copyRef.current, { opacity: 0, y: -16, duration: 0.45 }, 0)
                .to(zariRef.current, { opacity: 0, duration: 0.4 }, 0.05)
                .to(foldRef.current, { x: '42%', rotate: 6, duration: 1.05 }, 0.12)
                .to(clothRef.current, { x: '118%', rotate: 9, duration: 1.25 }, 0.18)
                .to(root, { clipPath: 'inset(0% 0% 0% 100%)', opacity: 0, duration: 1.05 }, 0.7);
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
                'invitation-intro-pallu absolute inset-0',
                opening && 'invitation-intro-pallu--opening',
                compact && 'invitation-intro-pallu--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Saree pallu invitation entrance"
            style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div className="invitation-intro-pallu-court" aria-hidden />
            <div className="invitation-intro-pallu-lamp" aria-hidden />
            <div className="invitation-intro-pallu-lattice" aria-hidden />

            <div ref={foldRef} className="invitation-intro-pallu-fold" aria-hidden />
            <div ref={clothRef} className="invitation-intro-pallu-cloth">
                <div className="invitation-intro-pallu-silk" aria-hidden />
                <div className="invitation-intro-pallu-buti" aria-hidden />
                <div ref={zariRef} className="invitation-intro-pallu-zari" aria-hidden />

                <div ref={copyRef} className="invitation-intro-pallu-copy">
                    <p className="invitation-intro-pallu-kicker">{content.ceremonyLine || 'With folded silk'}</p>
                    <p className="invitation-intro-pallu-mark">{mark}</p>
                    <h2 className="invitation-intro-pallu-hosts">{hosts}</h2>
                    {date ? <p className="invitation-intro-pallu-date">{date}</p> : null}
                    {!compact ? (
                        <button
                            type="button"
                            className="invitation-intro-pallu-cta"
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
                            Lift
                        </button>
                    ) : null}
                    {!compact ? <p className="invitation-intro-pallu-hint">{HINT}</p> : null}
                </div>
            </div>
        </div>
    );
}
