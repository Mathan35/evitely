import gsap from 'gsap';
import { useEffect, useRef } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

/** Dolly + bloom exit. */
export const ORBIT_OPEN_MS = 2600;
/** Live site peeks as rings expand. */
export const ORBIT_REVEAL_MS = 560;

const HINT = 'Tap the monogram — begin the first dance';

type Spark = {
    angle: number;
    radius: number;
    speed: number;
    size: number;
    alpha: number;
    depth: number;
};

function monogram(initials?: string | null): string {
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

function useOrbitField(enabled: boolean) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!enabled) {
            return;
        }
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
        const sparks: Spark[] = [];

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
        for (let i = 0; i < 96; i += 1) {
            sparks.push({
                angle: Math.random() * Math.PI * 2,
                radius: 56 + Math.random() * Math.min(width, height) * 0.46,
                speed: (Math.random() * 0.42 + 0.1) * (Math.random() > 0.5 ? 1 : -1),
                size: Math.random() * 2.8 + 0.5,
                alpha: Math.random() * 0.62 + 0.18,
                depth: Math.random(),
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
            const cx = width * 0.5;
            const cy = height * 0.46;
            for (const spark of sparks) {
                spark.angle += spark.speed * 0.011;
                const wobble = 1 + Math.sin(now * 0.0011 + spark.depth * 9) * 0.045;
                const x = cx + Math.cos(spark.angle) * spark.radius * wobble;
                const y = cy + Math.sin(spark.angle) * spark.radius * 0.58 * wobble;
                const pulse = 0.5 + 0.5 * Math.sin(now * 0.0024 + spark.depth * 11);
                ctx.beginPath();
                ctx.arc(x, y, spark.size * (0.65 + spark.depth * 0.55), 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 214, 168, ${spark.alpha * pulse})`;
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

export function InvitationIntroOrbitFx({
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
    const stageRef = useRef<HTMLDivElement>(null);
    const ringARef = useRef<HTMLDivElement>(null);
    const ringBRef = useRef<HTMLDivElement>(null);
    const ringCRef = useRef<HTMLDivElement>(null);
    const bloomRef = useRef<HTMLDivElement>(null);
    const canvasRef = useOrbitField(!compact);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);

    const mark = monogram(content.initials);
    const hosts = (content.hostsLine || '').trim();
    const date = (content.dateLongLine || content.dateLine || '').trim();
    const kicker = (content.ceremonyLine || content.inviteLine || 'The celebration begins').trim();

    useEffect(() => {
        const root = rootRef.current;
        const stage = stageRef.current;
        if (!root || !stage) {
            return;
        }

        const ctx = gsap.context(() => {
            gsap.set(stage, { opacity: 0, scale: 0.82, force3D: true });
            gsap.set([ringARef.current, ringBRef.current, ringCRef.current], {
                opacity: 0,
                scale: 0.62,
                force3D: true,
            });
            gsap.set(root.querySelectorAll('[data-orbit-copy]'), { opacity: 0, y: 22, force3D: true });
            gsap.set(bloomRef.current, { opacity: 0, scale: 0.3, force3D: true });

            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                gsap.set(stage, { opacity: 1, scale: 1 });
                gsap.set([ringARef.current, ringBRef.current, ringCRef.current], { opacity: 1, scale: 1 });
                gsap.set(root.querySelectorAll('[data-orbit-copy]'), { opacity: 1, y: 0 });
                return;
            }

            const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
            tl.to(stage, { opacity: 1, scale: 1, duration: 1.25 }, 0)
                .to(ringARef.current, { opacity: 1, scale: 1, duration: 1.15 }, 0.1)
                .to(ringBRef.current, { opacity: 1, scale: 1, duration: 1.15 }, 0.22)
                .to(ringCRef.current, { opacity: 0.85, scale: 1, duration: 1.1 }, 0.34)
                .to(root.querySelectorAll('[data-orbit-copy]'), { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 }, 0.4);

            if (!compact) {
                gsap.to(ringARef.current, {
                    rotation: 360,
                    duration: 32,
                    ease: 'none',
                    repeat: -1,
                    force3D: true,
                });
                gsap.to(ringBRef.current, {
                    rotation: -360,
                    duration: 44,
                    ease: 'none',
                    repeat: -1,
                    force3D: true,
                });
                gsap.to(ringCRef.current, {
                    rotation: 360,
                    duration: 58,
                    ease: 'none',
                    repeat: -1,
                    force3D: true,
                });
            }
        }, root);

        return () => ctx.revert();
    }, [compact, content.initials, content.hostsLine]);

    useEffect(() => {
        if (!opening) {
            timelineRef.current?.kill();
            timelineRef.current = null;
            return;
        }

        const root = rootRef.current;
        const stage = stageRef.current;
        if (!root || !stage) {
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
            tl.to(bloomRef.current, { opacity: 1, scale: 2.05, duration: 1 }, 0)
                .to([ringARef.current, ringBRef.current, ringCRef.current], { scale: 1.55, opacity: 0, duration: 1.2 }, 0.15)
                .to(stage, { scale: 1.7, opacity: 0, duration: 1.65 }, 0.25)
                .to(
                    root,
                    {
                        clipPath: 'circle(0% at 50% 46%)',
                        opacity: 0,
                        duration: 1.4,
                    },
                    0.6,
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
                'invitation-intro-orbit absolute inset-0',
                opening && 'invitation-intro-orbit--opening',
                compact && 'invitation-intro-orbit--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="First dance invitation entrance"
            style={{ clipPath: 'circle(150% at 50% 46%)' }}
        >
            <div className="invitation-intro-orbit-atmosphere" aria-hidden />
            <div className="invitation-intro-orbit-haze" aria-hidden />
            <div className="invitation-intro-orbit-floor" aria-hidden />
            <div className="invitation-intro-orbit-beams" aria-hidden />
            <div className="invitation-intro-orbit-vignette" aria-hidden />
            {!compact ? <canvas ref={canvasRef} className="invitation-intro-orbit-field" aria-hidden /> : null}
            <div ref={bloomRef} className="invitation-intro-orbit-bloom" aria-hidden />

            <div ref={stageRef} className="invitation-intro-orbit-stage">
                <div ref={ringARef} className="invitation-intro-orbit-ring invitation-intro-orbit-ring--outer" aria-hidden>
                    <span className="invitation-intro-orbit-ring-dash" />
                </div>
                <div ref={ringBRef} className="invitation-intro-orbit-ring invitation-intro-orbit-ring--mid" aria-hidden>
                    <span className="invitation-intro-orbit-ring-gem invitation-intro-orbit-ring-gem--a" />
                    <span className="invitation-intro-orbit-ring-gem invitation-intro-orbit-ring-gem--b" />
                </div>
                <div ref={ringCRef} className="invitation-intro-orbit-ring invitation-intro-orbit-ring--inner" aria-hidden />

                {compact ? (
                    <span className="invitation-intro-orbit-seal" aria-hidden>
                        <span className="invitation-intro-orbit-seal-rim" />
                        <span className="invitation-intro-orbit-seal-mark">{mark}</span>
                    </span>
                ) : (
                    <button
                        type="button"
                        className="invitation-intro-orbit-seal"
                        aria-label={`${HINT}. ${hosts || mark}`}
                        data-ripple="off"
                        disabled={opening}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (!opening) {
                                onOpen();
                            }
                        }}
                    >
                        <span className="invitation-intro-orbit-seal-glow" aria-hidden />
                        <span className="invitation-intro-orbit-seal-rim" aria-hidden />
                        <span className="invitation-intro-orbit-seal-mark">{mark}</span>
                        <span className="invitation-intro-orbit-seal-cta">Open</span>
                    </button>
                )}
            </div>

            <div className="invitation-intro-orbit-copy" data-orbit-copy>
                <p className="invitation-intro-orbit-kicker">{kicker}</p>
                {hosts ? <h2 className="invitation-intro-orbit-hosts">{hosts}</h2> : null}
                {date ? <p className="invitation-intro-orbit-date">{date}</p> : null}
                {!compact ? <p className="invitation-intro-orbit-hint">{HINT}</p> : null}
            </div>
        </div>
    );
}
