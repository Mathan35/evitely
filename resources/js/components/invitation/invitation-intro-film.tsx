import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import {
    cinematicDate,
    cinematicHosts,
    cinematicMonogram,
    cinematicReducedMotion,
} from '@/lib/invitation-intro-cinematic';
import { cn } from '@/lib/utils';

export const FILM_OPEN_MS = 3450;
export const FILM_REVEAL_MS = 980;

const HINT = 'Tap the leader — start the reel';

export function InvitationIntroFilmFx({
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
    const reelRef = useRef<HTMLDivElement>(null);
    const countRef = useRef<HTMLDivElement>(null);
    const sweepRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const flashRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);
    const [count, setCount] = useState(3);

    const mark = cinematicMonogram(content.initials);
    const hosts = cinematicHosts(content);
    const date = cinematicDate(content);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const ctx = gsap.context(() => {
            gsap.set(reelRef.current, { opacity: 0, scale: 0.88, force3D: true });
            gsap.set(sweepRef.current, { rotate: -90, opacity: 0.2, force3D: true });
            gsap.set(copyRef.current, { opacity: 0, y: 16, force3D: true });
            gsap.set(flashRef.current, { opacity: 0, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set(reelRef.current, { opacity: 1, scale: 1 });
                gsap.set(sweepRef.current, { rotate: 0, opacity: 0.55 });
                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(reelRef.current, { opacity: 1, scale: 1, duration: 0.9 }, 0)
                .to(sweepRef.current, { rotate: 270, opacity: 0.7, duration: 2.4, ease: 'none', repeat: -1 }, 0.1)
                .to(copyRef.current, { opacity: 1, y: 0, duration: 0.75 }, 0.35);
        }, root);
        return () => ctx.revert();
    }, [compact, content.hostsLine, content.initials]);

    useEffect(() => {
        if (!opening) {
            timelineRef.current?.kill();
            timelineRef.current = null;
            setCount(3);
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
            tl.to(copyRef.current, { opacity: 0, duration: 0.3 }, 0)
                .add(() => setCount(3), 0.05)
                .fromTo(countRef.current, { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 0.28 }, 0.08)
                .to(countRef.current, { opacity: 0, scale: 0.86, duration: 0.22 }, 0.72)
                .add(() => setCount(2), 0.95)
                .fromTo(countRef.current, { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 0.28 }, 0.98)
                .to(countRef.current, { opacity: 0, scale: 0.86, duration: 0.22 }, 1.62)
                .add(() => setCount(1), 1.85)
                .fromTo(countRef.current, { opacity: 0, scale: 1.35 }, { opacity: 1, scale: 1, duration: 0.28 }, 1.88)
                .to(countRef.current, { opacity: 0, duration: 0.2 }, 2.5)
                .to(flashRef.current, { opacity: 0.92, duration: 0.12 }, 2.58)
                .to(flashRef.current, { opacity: 0, duration: 0.28 }, 2.72)
                .to(reelRef.current, { scale: 1.35, opacity: 0, duration: 0.7 }, 2.62)
                .to(root, { clipPath: 'inset(0% 0% 0% 100%)', opacity: 0, duration: 0.85 }, 2.78);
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
                'invitation-intro-film absolute inset-0',
                opening && 'invitation-intro-film--opening',
                compact && 'invitation-intro-film--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Film leader invitation entrance"
            style={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div className="invitation-intro-film-strip invitation-intro-film-strip--left" aria-hidden />
            <div className="invitation-intro-film-strip invitation-intro-film-strip--right" aria-hidden />
            <div className="invitation-intro-film-grain" aria-hidden />
            <div className="invitation-intro-film-scratch" aria-hidden />
            <div ref={flashRef} className="invitation-intro-film-flash" aria-hidden />

            <div ref={reelRef} className="invitation-intro-film-leader">
                <div className="invitation-intro-film-ring" aria-hidden />
                <div ref={sweepRef} className="invitation-intro-film-sweep" aria-hidden />
                <div className="invitation-intro-film-cross" aria-hidden />
                <div
                    ref={countRef}
                    className={cn('invitation-intro-film-count', opening && !compact && 'invitation-intro-film-count--live')}
                    aria-hidden={!opening}
                >
                    {count}
                </div>
                {compact ? (
                    <span className="invitation-intro-film-mark">{mark}</span>
                ) : !opening ? (
                    <button
                        type="button"
                        className="invitation-intro-film-play"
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
                        {mark}
                    </button>
                ) : null}
            </div>

            <div ref={copyRef} className="invitation-intro-film-copy">
                <p className="invitation-intro-film-kicker">Picture start</p>
                <h2 className="invitation-intro-film-hosts">{hosts}</h2>
                {date ? <p className="invitation-intro-film-date">{date}</p> : null}
                {!compact ? <p className="invitation-intro-film-hint">{HINT}</p> : null}
            </div>
        </div>
    );
}
