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

export const PETALS_OPEN_MS = 2750;
export const PETALS_REVEAL_MS = 640;

const HINT = 'Tap the sky — let the petals part';

type Petal = {
    x: number;
    y: number;
    size: number;
    rot: number;
    spin: number;
    fall: number;
    drift: number;
    hue: number;
    depth: number;
};

function usePetalRain(enabled: boolean, clearing: boolean) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const clearingRef = useRef(clearing);
    clearingRef.current = clearing;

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
        const petals: Petal[] = [];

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

        const spawn = (fromTop: boolean): Petal => ({
            x: Math.random() * width,
            y: fromTop ? -20 - Math.random() * height * 0.4 : Math.random() * height,
            size: 7 + Math.random() * 16,
            rot: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.06,
            fall: 0.55 + Math.random() * 1.15,
            drift: (Math.random() - 0.5) * 0.7,
            hue: 330 + Math.random() * 28,
            depth: Math.random(),
        });

        resize();
        const count = Math.min(86, Math.round((width * height) / 14000) + 28);
        for (let i = 0; i < count; i += 1) {
            petals.push(spawn(false));
        }

        const host = canvas.parentElement;
        const observer = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(() => resize()) : null;
        observer?.observe(host as Element);

        const tick = (now = 0) => {
            if (!alive) {
                return;
            }
            ctx.clearRect(0, 0, width, height);
            const parting = clearingRef.current;
            const center = width * 0.5;
            for (const petal of petals) {
                petal.y += petal.fall * (0.7 + petal.depth * 0.7) * (parting ? 1.85 : 1);
                petal.x += petal.drift + Math.sin(now * 0.0012 + petal.depth * 8) * 0.35;
                petal.rot += petal.spin;
                if (parting) {
                    petal.x += (petal.x < center ? -1 : 1) * (1.4 + petal.depth);
                }
                if (petal.y > height + 30 || petal.x < -40 || petal.x > width + 40) {
                    if (parting) {
                        petal.y = height + 80;
                    } else {
                        Object.assign(petal, spawn(true));
                    }
                }
                ctx.save();
                ctx.translate(petal.x, petal.y);
                ctx.rotate(petal.rot);
                ctx.scale(1, 0.62);
                ctx.beginPath();
                ctx.ellipse(0, 0, petal.size, petal.size * 0.58, 0, 0, Math.PI * 2);
                ctx.fillStyle = `hsla(${petal.hue}, 62%, ${58 + petal.depth * 12}%, ${0.42 + petal.depth * 0.4})`;
                ctx.fill();
                ctx.restore();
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

export function InvitationIntroPetalsFx({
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
    const copyRef = useRef<HTMLDivElement>(null);
    const veilRef = useRef<HTMLDivElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);
    const canvasRef = usePetalRain(!compact, opening);

    const mark = cinematicMonogram(content.initials);
    const hosts = cinematicHosts(content);
    const date = cinematicDate(content);
    const kicker = (content.ceremonyLine || 'After the rain').trim();

    useEffect(() => {
        const root = rootRef.current;
        if (!root) {
            return;
        }
        const ctx = gsap.context(() => {
            gsap.set(skyRef.current, { opacity: 0, scale: 1.08, force3D: true });
            gsap.set(copyRef.current, { opacity: 0, y: 26, force3D: true });
            gsap.set(root.querySelectorAll('[data-petal-chip]'), { opacity: 0, y: 18, scale: 0.8, force3D: true });
            gsap.set(veilRef.current, { opacity: 0.85, force3D: true });

            if (cinematicReducedMotion()) {
                gsap.set(skyRef.current, { opacity: 1, scale: 1 });
                gsap.set(copyRef.current, { opacity: 1, y: 0 });
                gsap.set(root.querySelectorAll('[data-petal-chip]'), { opacity: 1, y: 0, scale: 1 });
                gsap.set(veilRef.current, { opacity: 0.35 });
                return;
            }

            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .to(skyRef.current, { opacity: 1, scale: 1, duration: 1.35 }, 0)
                .to(veilRef.current, { opacity: 0.28, duration: 1.2 }, 0.1)
                .to(root.querySelectorAll('[data-petal-chip]'), { opacity: 1, y: 0, scale: 1, duration: 0.9, stagger: 0.08 }, 0.35)
                .to(copyRef.current, { opacity: 1, y: 0, duration: 0.95 }, 0.48);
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
            tl.to(root.querySelectorAll('[data-petal-chip]'), {
                x: (i) => (i % 2 === 0 ? -90 : 90),
                y: (i) => (i < 3 ? -70 : 80),
                opacity: 0,
                scale: 1.35,
                duration: 0.9,
                stagger: 0.04,
            }, 0)
                .to(copyRef.current, { opacity: 0, y: -22, duration: 0.7 }, 0.18)
                .to(veilRef.current, { opacity: 0, duration: 0.8 }, 0.22)
                .to(skyRef.current, { scale: 1.18, opacity: 0.2, duration: 1.2 }, 0.28)
                .to(root, { clipPath: 'circle(0% at 50% 42%)', opacity: 0, duration: 1.25 }, 0.7);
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
                'invitation-intro-petals absolute inset-0',
                opening && 'invitation-intro-petals--opening',
                compact && 'invitation-intro-petals--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Rain of petals invitation entrance"
            style={{ clipPath: 'circle(150% at 50% 42%)' }}
            onClick={() => {
                if (!compact && !opening) {
                    onOpen();
                }
            }}
        >
            <div ref={skyRef} className="invitation-intro-petals-sky" aria-hidden />
            <div className="invitation-intro-petals-sun" aria-hidden />
            <div className="invitation-intro-petals-horizon" aria-hidden />
            <div ref={veilRef} className="invitation-intro-petals-rainveil" aria-hidden />
            {!compact ? <canvas ref={canvasRef} className="invitation-intro-petals-field" aria-hidden /> : null}

            {[0, 1, 2, 3, 4, 5].map((index) => (
                <span
                    key={index}
                    data-petal-chip
                    className={`invitation-intro-petals-chip invitation-intro-petals-chip--${index}`}
                    aria-hidden
                />
            ))}

            <div ref={copyRef} className="invitation-intro-petals-copy">
                <p className="invitation-intro-petals-kicker">{kicker}</p>
                <h2 className="invitation-intro-petals-hosts">{hosts}</h2>
                <p className="invitation-intro-petals-mark">{mark}</p>
                {date ? <p className="invitation-intro-petals-date">{date}</p> : null}
                {!compact ? (
                    <button
                        type="button"
                        className="invitation-intro-petals-cta"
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
                        Clear the sky
                    </button>
                ) : null}
                {!compact ? <p className="invitation-intro-petals-hint">{HINT}</p> : null}
            </div>
        </div>
    );
}
