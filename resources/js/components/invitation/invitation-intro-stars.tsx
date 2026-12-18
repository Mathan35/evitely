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

export const STARS_OPEN_MS = 2800;
export const STARS_REVEAL_MS = 660;

const HINT = 'Tap the brightest star — follow the map';

const HEART_STARS = [
    { x: 50, y: 28 },
    { x: 38, y: 24 },
    { x: 28, y: 32 },
    { x: 26, y: 44 },
    { x: 34, y: 56 },
    { x: 50, y: 68 },
    { x: 66, y: 56 },
    { x: 74, y: 44 },
    { x: 72, y: 32 },
    { x: 62, y: 24 },
] as const;

const LINES = HEART_STARS.map((star, index) => {
    const next = HEART_STARS[(index + 1) % HEART_STARS.length];
    const dx = next.x - star.x;
    const dy = next.y - star.y;
    return {
        id: `line-${index}`,
        x: star.x,
        y: star.y,
        length: Math.sqrt(dx * dx + dy * dy),
        angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
});

type Twinkle = { x: number; y: number; r: number; a: number; s: number };

function useStarfield(enabled: boolean) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!enabled) {
            return;
        }
        const canvas = canvasRef.current;
        if (!canvas || cinematicReducedMotion()) {
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        let width = 1;
        let height = 1;
        let raf = 0;
        let alive = true;
        const stars: Twinkle[] = [];

        const resize = () => {
            const host = canvas.parentElement;
            const rect = host?.getBoundingClientRect();
            width = Math.max(1, rect?.width || 1);
            height = Math.max(1, rect?.height || 1);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resize();
        for (let i = 0; i < 140; i += 1) {
            stars.push({
                x: Math.random(),
                y: Math.random(),
                r: Math.random() * 1.4 + 0.3,
                a: Math.random() * 0.7 + 0.2,
                s: Math.random() * 2 + 0.4,
            });
        }

        const host = canvas.parentElement;
        const observer = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(() => resize()) : null;
        observer?.observe(host as Element);

        const tick = (now = 0) => {
            if (!alive) {
                return;
            }
            ctx.clearRect(0, 0, width, height);
            for (const star of stars) {
                const pulse = 0.45 + 0.55 * Math.sin(now * 0.002 * star.s + star.x * 12);
                ctx.beginPath();
                ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(232, 220, 255, ${star.a * pulse})`;
                ctx.fill();
            }
            raf = window.requestAnimationFrame(tick);
        };
        raf = window.requestAnimationFrame(tick);
        return () => {
            alive = false;
            window.cancelAnimationFrame(raf);
            observer?.disconnect();
        };
    }, [enabled]);

    return canvasRef;
}

export function InvitationIntroStarsFx({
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
    const mapRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const diveRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);
    const canvasRef = useStarfield(!compact);

    const mark = cinematicMonogram(content.initials);
    const hosts = cinematicHosts(content);
    const date = cinematicDate(content);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const ctx = gsap.context(() => {
            gsap.set(mapRef.current, { opacity: 0, scale: 0.86, force3D: true });
            gsap.set(root.querySelectorAll('[data-star-node]'), { opacity: 0, scale: 0.2, force3D: true });
            gsap.set(root.querySelectorAll('[data-star-line]'), { opacity: 0, scaleX: 0, force3D: true });
            gsap.set(copyRef.current, { opacity: 0, y: 20, force3D: true });
            gsap.set(diveRef.current, { opacity: 0, scale: 0.2, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set(mapRef.current, { opacity: 1, scale: 1 });
                gsap.set(root.querySelectorAll('[data-star-node]'), { opacity: 1, scale: 1 });
                gsap.set(root.querySelectorAll('[data-star-line]'), { opacity: 0.7, scaleX: 1 });
                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(mapRef.current, { opacity: 1, scale: 1, duration: 1.1 }, 0)
                .to(root.querySelectorAll('[data-star-node]'), { opacity: 1, scale: 1, duration: 0.55, stagger: 0.06 }, 0.18)
                .to(
                    root.querySelectorAll('[data-star-line]'),
                    { opacity: 0.78, scaleX: 1, duration: 0.55, stagger: 0.07, transformOrigin: 'left center' },
                    0.42,
                )
                .to(copyRef.current, { opacity: 1, y: 0, duration: 0.8 }, 0.85);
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
            tl.to(diveRef.current, { opacity: 1, scale: 2.4, duration: 0.9 }, 0)
                .to(mapRef.current, { scale: 1.55, opacity: 0, duration: 1.15 }, 0.12)
                .to(copyRef.current, { opacity: 0, y: -16, duration: 0.55 }, 0.18)
                .to(root, { clipPath: 'circle(0% at 50% 46%)', opacity: 0, duration: 1.2 }, 0.7);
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
                'invitation-intro-stars absolute inset-0',
                opening && 'invitation-intro-stars--opening',
                compact && 'invitation-intro-stars--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Constellation map invitation entrance"
            style={{ clipPath: 'circle(150% at 50% 46%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div className="invitation-intro-stars-void" aria-hidden />
            <div className="invitation-intro-stars-nebula" aria-hidden />
            {!compact ? <canvas ref={canvasRef} className="invitation-intro-stars-field" aria-hidden /> : null}
            <div ref={diveRef} className="invitation-intro-stars-dive" aria-hidden />

            <div ref={mapRef} className="invitation-intro-stars-map">
                {LINES.map((line) => (
                    <span
                        key={line.id}
                        className="invitation-intro-stars-line-wrap"
                        style={{
                            left: `${line.x}%`,
                            top: `${line.y}%`,
                            width: `${line.length}%`,
                            transform: `rotate(${line.angle}deg)`,
                        }}
                        aria-hidden
                    >
                        <span data-star-line className="invitation-intro-stars-line" />
                    </span>
                ))}
                {HEART_STARS.map((star, index) => (
                    <span
                        key={`node-${index}`}
                        data-star-node
                        className={cn('invitation-intro-stars-node', index === 5 && 'invitation-intro-stars-node--hero')}
                        style={{ left: `${star.x}%`, top: `${star.y}%` }}
                        aria-hidden
                    />
                ))}
                {!compact ? (
                    <button
                        type="button"
                        className="invitation-intro-stars-core"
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
                        <span>{mark}</span>
                    </button>
                ) : (
                    <span className="invitation-intro-stars-core" aria-hidden>
                        <span>{mark}</span>
                    </span>
                )}
            </div>

            <div ref={copyRef} className="invitation-intro-stars-copy">
                <p className="invitation-intro-stars-kicker">{content.ceremonyLine || 'Written in the stars'}</p>
                <h2 className="invitation-intro-stars-hosts">{hosts}</h2>
                {date ? <p className="invitation-intro-stars-date">{date}</p> : null}
                {!compact ? <p className="invitation-intro-stars-hint">{HINT}</p> : null}
            </div>
        </div>
    );
}
