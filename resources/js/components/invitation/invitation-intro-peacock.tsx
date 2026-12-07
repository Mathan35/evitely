import { useEffect, useId, useRef } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

/** 3D doors ~1.85s + overlay fade (1.1s @ 1.15s delay). */
export const PEACOCK_OPEN_MS = 2300;
/** Live site peeks through as the emerald doors begin to swing. */
export const PEACOCK_REVEAL_MS = 420;

const TORAN = '\u2638 Shubh Vivah \u2022 With Divine Blessings \u2638';
const DOOR_HINT = 'Tap seal or wait a moment as the doors open';

type Ember = {
    x: number;
    y: number;
    radius: number;
    speedY: number;
    speedX: number;
    alpha: number;
    pulse: number;
    isPetal: boolean;
};

function peacockMonogram(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    return compact || '\u00b7';
}

function PeacockBell({ gradId, delay }: { gradId: string; delay?: boolean }) {
    const fill = `url(#${gradId})`;

    return (
        <svg
            className={cn(
                'invitation-intro-peacock-bell',
                delay && 'invitation-intro-peacock-bell--delay',
            )}
            viewBox="0 0 64 128"
            fill="none"
            aria-hidden
        >
            <line x1="32" y1="0" x2="32" y2="54" stroke={fill} strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="32" cy="56" r="4" fill={fill} />
            <path
                d="M32 60 C20 60, 16 76, 12 96 L52 96 C48 76, 44 60, 32 60 Z"
                fill={fill}
                stroke="#FFF1E8"
                strokeWidth="1"
            />
            <ellipse cx="32" cy="96" rx="21" ry="4" fill="#783E24" />
            <circle cx="32" cy="102" r="4.5" fill="#F8D7C4" />
            <defs>
                <linearGradient id={gradId} x1="12" y1="54" x2="52" y2="104" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFF1E8" />
                    <stop offset="50%" stopColor="#D99372" />
                    <stop offset="100%" stopColor="#783E24" />
                </linearGradient>
            </defs>
        </svg>
    );
}

/** Sacred lotus mandala with peacock plume lattice + octagonal courtyard frame. */
function PeacockMandala({
    gradId,
    glowId,
    monogram,
}: {
    gradId: string;
    glowId: string;
    monogram: string;
}) {
    const stroke = `url(#${gradId})`;
    const markSize = monogram.length > 4 ? 22 : 30;

    return (
        <div className="invitation-intro-peacock-mandala">
            <svg viewBox="0 0 240 240" className="invitation-intro-peacock-mandala-svg" fill="none" aria-hidden>
                <defs>
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FFF1E8" />
                        <stop offset="50%" stopColor="#D99372" />
                        <stop offset="100%" stopColor="#8F4C2E" />
                    </linearGradient>
                    <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#D99372" stopOpacity="0.28" />
                        <stop offset="70%" stopColor="#0E4A54" stopOpacity="0.16" />
                        <stop offset="100%" stopColor="#061518" stopOpacity="0" />
                    </radialGradient>
                </defs>

                <circle cx="120" cy="120" r="112" fill={`url(#${glowId})`} />

                <g className="invitation-intro-peacock-spin">
                    <circle
                        cx="120"
                        cy="120"
                        r="102"
                        stroke={stroke}
                        strokeWidth="0.9"
                        strokeDasharray="2 6"
                        opacity="0.75"
                    />
                    <ellipse cx="120" cy="24" rx="8" ry="14" stroke={stroke} strokeWidth="1" opacity="0.85" />
                    <ellipse cx="120" cy="216" rx="8" ry="14" stroke={stroke} strokeWidth="1" opacity="0.85" />
                    <ellipse cx="24" cy="120" rx="14" ry="8" stroke={stroke} strokeWidth="1" opacity="0.85" />
                    <ellipse cx="216" cy="120" rx="14" ry="8" stroke={stroke} strokeWidth="1" opacity="0.85" />
                    <ellipse
                        cx="52"
                        cy="52"
                        rx="11"
                        ry="7"
                        transform="rotate(45 52 52)"
                        stroke={stroke}
                        strokeWidth="0.95"
                        opacity="0.75"
                    />
                    <ellipse
                        cx="188"
                        cy="188"
                        rx="11"
                        ry="7"
                        transform="rotate(45 188 188)"
                        stroke={stroke}
                        strokeWidth="0.95"
                        opacity="0.75"
                    />
                    <ellipse
                        cx="188"
                        cy="52"
                        rx="11"
                        ry="7"
                        transform="rotate(-45 188 52)"
                        stroke={stroke}
                        strokeWidth="0.95"
                        opacity="0.75"
                    />
                    <ellipse
                        cx="52"
                        cy="188"
                        rx="11"
                        ry="7"
                        transform="rotate(-45 52 188)"
                        stroke={stroke}
                        strokeWidth="0.95"
                        opacity="0.75"
                    />
                </g>

                <g className="invitation-intro-peacock-spin invitation-intro-peacock-spin--reverse">
                    <polygon
                        points="120,46 172,68 194,120 172,172 120,194 68,172 46,120 68,68"
                        stroke={stroke}
                        strokeWidth="0.95"
                        opacity="0.62"
                    />
                </g>

                <circle
                    cx="120"
                    cy="120"
                    r="68"
                    stroke={stroke}
                    strokeWidth="1.6"
                    className="invitation-intro-peacock-crest"
                />
                <polygon
                    points="120,64 160,92 160,148 120,176 80,148 80,92"
                    stroke={stroke}
                    strokeWidth="1.25"
                    className="invitation-intro-peacock-crest invitation-intro-peacock-crest--delay"
                />

                <text
                    x="120"
                    y="131"
                    textAnchor="middle"
                    fill={stroke}
                    fontFamily="'Cinzel Decorative', Cinzel, 'Cormorant Garamond', serif"
                    fontSize={markSize}
                    fontWeight="700"
                    letterSpacing="2"
                >
                    {monogram}
                </text>
            </svg>
        </div>
    );
}

/**
 * Marigold petals drift down; rose-copper diya embers rise.
 * Skipped for compact thumbs and prefers-reduced-motion.
 */
function usePeacockEmbers(enabled: boolean) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!enabled) {
            return;
        }
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (media.matches) {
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
        const embers: Ember[] = [];

        const resize = () => {
            const host = canvas.parentElement;
            const rect = host?.getBoundingClientRect();
            width = Math.max(1, rect?.width || canvas.clientWidth || 1);
            height = Math.max(1, rect?.height || canvas.clientHeight || 1);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        resize();
        for (let i = 0; i < 60; i += 1) {
            const isPetal = i % 4 === 0;
            embers.push({
                x: Math.random() * width,
                y: Math.random() * height,
                radius: isPetal ? Math.random() * 4.5 + 3 : Math.random() * 2.2 + 0.7,
                speedY: isPetal ? Math.random() * 0.45 + 0.2 : -(Math.random() * 0.42 + 0.14),
                speedX: (Math.random() - 0.5) * 0.38,
                alpha: Math.random() * 0.65 + 0.25,
                pulse: Math.random() * Math.PI * 2,
                isPetal,
            });
        }

        const host = canvas.parentElement;
        const observer = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(() => resize()) : null;
        observer?.observe(host as Element);

        const tick = () => {
            if (!alive) {
                return;
            }
            ctx.clearRect(0, 0, width, height);
            for (const ember of embers) {
                ember.x += ember.speedX + Math.sin(ember.pulse) * 0.18;
                ember.y += ember.speedY;
                ember.pulse += 0.025;

                if (ember.y < -12) {
                    ember.y = height + 12;
                }
                if (ember.y > height + 12) {
                    ember.y = -12;
                }
                if (ember.x < -12) {
                    ember.x = width + 12;
                }
                if (ember.x > width + 12) {
                    ember.x = -12;
                }

                const currentAlpha = Math.max(0.12, Math.min(0.92, ember.alpha + Math.sin(ember.pulse) * 0.22));
                if (ember.isPetal) {
                    ctx.save();
                    ctx.translate(ember.x, ember.y);
                    ctx.rotate(ember.pulse * 0.7);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, ember.radius, ember.radius * 0.55, 0, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(245, 158, 11, ${currentAlpha * 0.75})`;
                    ctx.fill();
                    ctx.restore();
                } else {
                    const glow = ctx.createRadialGradient(ember.x, ember.y, 0, ember.x, ember.y, ember.radius * 3);
                    glow.addColorStop(0, `rgba(255, 241, 232, ${currentAlpha})`);
                    glow.addColorStop(0.5, `rgba(217, 147, 114, ${currentAlpha * 0.5})`);
                    glow.addColorStop(1, 'rgba(217, 147, 114, 0)');
                    ctx.beginPath();
                    ctx.arc(ember.x, ember.y, ember.radius * 3, 0, Math.PI * 2);
                    ctx.fillStyle = glow;
                    ctx.fill();
                }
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

export function InvitationIntroPeacockFx({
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
    const uid = useId().replace(/:/g, '');
    const canvasRef = usePeacockEmbers(!compact);
    const hosts = (content.hostsLine || '').trim() || 'You are invited';
    const dateLabel = (content.dateLongLine || content.dateLine || '').trim();
    const placeLabel = (content.placeLine || '').trim();
    const meta = [dateLabel, placeLabel].filter(Boolean).join(' \u2022 ');
    const suppliedCta = (content.openCta || '').trim();
    const cta = !suppliedCta || suppliedCta.toLowerCase() === 'open' ? 'Open Invitation' : suppliedCta;
    const ariaLabel = (content.openHint || DOOR_HINT).trim() || DOOR_HINT;
    const monogram = peacockMonogram(content.initials);

    const ctaBody = (
        <>
            <span className="invitation-intro-peacock-btn-seal" aria-hidden>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                </svg>
            </span>
            <span className="invitation-intro-peacock-btn-label">{cta}</span>
        </>
    );

    return (
        <div
            className={cn(
                'invitation-intro-peacock absolute inset-0',
                opening && 'invitation-intro-peacock--opening',
                compact && 'invitation-intro-peacock--compact',
            )}
        >
            <div className="invitation-intro-peacock-spill" aria-hidden />
            <div className="invitation-intro-peacock-door invitation-intro-peacock-door--left" aria-hidden />
            <div className="invitation-intro-peacock-door invitation-intro-peacock-door--right" aria-hidden />
            <div className="invitation-intro-peacock-seam" aria-hidden />

            {compact ? null : (
                <canvas ref={canvasRef} className="invitation-intro-peacock-particles" aria-hidden />
            )}

            <div className="invitation-intro-peacock-top">
                <PeacockBell gradId={`peacock-bell-l-${uid}`} />
                <div className="invitation-intro-peacock-toran invitation-intro-peacock-fade">
                    <p className="invitation-intro-peacock-toran-line">{TORAN}</p>
                </div>
                <PeacockBell gradId={`peacock-bell-r-${uid}`} delay />
            </div>

            <div className="invitation-intro-peacock-stage">
                <PeacockMandala
                    gradId={`peacock-gold-${uid}`}
                    glowId={`peacock-glow-${uid}`}
                    monogram={monogram}
                />

                <p className="invitation-intro-peacock-kicker invitation-intro-peacock-fade invitation-intro-peacock-fade--1">
                    Together With Their Families
                </p>

                <h2 className="invitation-intro-peacock-names invitation-intro-peacock-fade invitation-intro-peacock-fade--2">
                    {hosts}
                </h2>

                <div
                    className="invitation-intro-peacock-rule invitation-intro-peacock-fade invitation-intro-peacock-fade--2"
                    aria-hidden
                >
                    <span className="invitation-intro-peacock-rule-line invitation-intro-peacock-rule-line--left" />
                    <span className="invitation-intro-peacock-rule-gem" />
                    <span className="invitation-intro-peacock-rule-line invitation-intro-peacock-rule-line--right" />
                </div>

                {meta ? (
                    <p className="invitation-intro-peacock-meta invitation-intro-peacock-fade invitation-intro-peacock-fade--3">
                        {meta}
                    </p>
                ) : null}

                <div className="invitation-intro-peacock-cta invitation-intro-peacock-fade invitation-intro-peacock-fade--4">
                    {compact ? (
                        <span className="invitation-intro-peacock-btn" aria-hidden>
                            {ctaBody}
                        </span>
                    ) : (
                        <button
                            type="button"
                            className="invitation-intro-peacock-btn"
                            aria-label={`${cta}. ${ariaLabel}`}
                            data-ripple="off"
                            disabled={opening}
                            onClick={(event) => {
                                event.stopPropagation();
                                if (!opening) {
                                    onOpen();
                                }
                            }}
                        >
                            {ctaBody}
                        </button>
                    )}
                    <span className="invitation-intro-peacock-hint">{DOOR_HINT}</span>
                </div>
            </div>
        </div>
    );
}
