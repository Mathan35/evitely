import { useEffect, useId, useRef } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

/** Velvet drapes finish parting in ~1.9s; hold overlay until clear. */
export const ROYAL_OPEN_MS = 1950;
/** Live site shows through as soon as the curtains begin to part. */
export const ROYAL_REVEAL_MS = 220;

const TORAN = 'A Royal Celebration';
const CURTAIN_HINT = 'Break the wax seal to part the drapes';

type Ember = {
    x: number;
    y: number;
    radius: number;
    speedY: number;
    speedX: number;
    alpha: number;
    pulse: number;
};

function royalMonogram(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    return compact || '\u00b7';
}

/** Soft hanging gold tassels — distinct from peacock temple bells. */
function RoyalTassel({ delay }: { delay?: boolean }) {
    return (
        <span
            className={cn(
                'invitation-intro-royal-tassel',
                delay && 'invitation-intro-royal-tassel--delay',
            )}
            aria-hidden
        >
            <span className="invitation-intro-royal-tassel-cord" />
            <span className="invitation-intro-royal-tassel-knot" />
            <span className="invitation-intro-royal-tassel-fringe" />
        </span>
    );
}

/** Concentric lotus petals + crest — classic palace mark, not peacock plumes. */
function RoyalMandala({ gradId, glowId, monogram }: { gradId: string; glowId: string; monogram: string }) {
    const stroke = `url(#${gradId})`;
    const markSize = monogram.length > 4 ? 22 : 30;

    return (
        <div className="invitation-intro-royal-mandala">
            <svg viewBox="0 0 240 240" className="invitation-intro-royal-mandala-svg" fill="none" aria-hidden>
                <defs>
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FFF6D6" />
                        <stop offset="45%" stopColor="#E8C76A" />
                        <stop offset="100%" stopColor="#8F6A14" />
                    </linearGradient>
                    <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#E8C76A" stopOpacity="0.32" />
                        <stop offset="65%" stopColor="#6B1028" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#14040A" stopOpacity="0" />
                    </radialGradient>
                </defs>

                <circle cx="120" cy="120" r="112" fill={`url(#${glowId})`} />

                <g className="invitation-intro-royal-spin">
                    {Array.from({ length: 12 }, (_, i) => {
                        const a = (i * 30 * Math.PI) / 180;
                        const cx = 120 + Math.cos(a) * 92;
                        const cy = 120 + Math.sin(a) * 92;
                        return (
                            <path
                                key={i}
                                d={`M${cx} ${cy - 16} C${cx + 9} ${cy - 4}, ${cx + 9} ${cy + 4}, ${cx} ${cy + 16} C${cx - 9} ${cy + 4}, ${cx - 9} ${cy - 4}, ${cx} ${cy - 16} Z`}
                                fill={stroke}
                                opacity="0.78"
                            />
                        );
                    })}
                    <circle cx="120" cy="120" r="78" stroke={stroke} strokeWidth="1" opacity="0.55" />
                </g>

                <g className="invitation-intro-royal-spin invitation-intro-royal-spin--reverse">
                    {Array.from({ length: 8 }, (_, i) => {
                        const a = (i * 45 * Math.PI) / 180;
                        const cx = 120 + Math.cos(a) * 54;
                        const cy = 120 + Math.sin(a) * 54;
                        return (
                            <ellipse
                                key={i}
                                cx={cx}
                                cy={cy}
                                rx="7"
                                ry="14"
                                transform={`rotate(${i * 45} ${cx} ${cy})`}
                                stroke={stroke}
                                strokeWidth="1"
                                opacity="0.7"
                            />
                        );
                    })}
                </g>

                <circle cx="120" cy="120" r="38" stroke={stroke} strokeWidth="1.8" className="invitation-intro-royal-crest" />
                <circle
                    cx="120"
                    cy="120"
                    r="28"
                    stroke={stroke}
                    strokeWidth="1.1"
                    className="invitation-intro-royal-crest invitation-intro-royal-crest--delay"
                />

                <text
                    x="120"
                    y="131"
                    textAnchor="middle"
                    fill={stroke}
                    fontFamily="Cinzel, 'Cormorant Garamond', serif"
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

/** Soft rising gold dust only — no marigold petals (peacock owns those). */
function useRoyalEmbers(enabled: boolean) {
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
        for (let i = 0; i < 42; i += 1) {
            embers.push({
                x: Math.random() * width,
                y: Math.random() * height,
                radius: Math.random() * 1.8 + 0.5,
                speedY: -(Math.random() * 0.35 + 0.1),
                speedX: (Math.random() - 0.5) * 0.22,
                alpha: Math.random() * 0.55 + 0.2,
                pulse: Math.random() * Math.PI * 2,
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
                ember.x += ember.speedX + Math.sin(ember.pulse) * 0.12;
                ember.y += ember.speedY;
                ember.pulse += 0.02;

                if (ember.y < -12) {
                    ember.y = height + 12;
                }
                if (ember.x < -12) {
                    ember.x = width + 12;
                }
                if (ember.x > width + 12) {
                    ember.x = -12;
                }

                const currentAlpha = Math.max(0.1, Math.min(0.85, ember.alpha + Math.sin(ember.pulse) * 0.18));
                const glow = ctx.createRadialGradient(ember.x, ember.y, 0, ember.x, ember.y, ember.radius * 3.2);
                glow.addColorStop(0, `rgba(255, 246, 214, ${currentAlpha})`);
                glow.addColorStop(0.55, `rgba(232, 199, 106, ${currentAlpha * 0.45})`);
                glow.addColorStop(1, 'rgba(232, 199, 106, 0)');
                ctx.beginPath();
                ctx.arc(ember.x, ember.y, ember.radius * 3.2, 0, Math.PI * 2);
                ctx.fillStyle = glow;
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

export function InvitationIntroRoyalFx({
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
    const canvasRef = useRoyalEmbers(!compact);
    const hosts = (content.hostsLine || '').trim() || 'You are invited';
    const dateLabel = (content.dateLongLine || content.dateLine || '').trim();
    const placeLabel = (content.placeLine || '').trim();
    const meta = [dateLabel, placeLabel].filter(Boolean).join(' \u2022 ');
    const suppliedCta = (content.openCta || '').trim();
    const cta = !suppliedCta || suppliedCta.toLowerCase() === 'open' ? 'Open' : suppliedCta;
    const ariaLabel = (content.openHint || CURTAIN_HINT).trim() || CURTAIN_HINT;
    const monogram = royalMonogram(content.initials);

    const sealBody = (
        <>
            <span className="invitation-intro-royal-wax-ring" aria-hidden />
            <span className="invitation-intro-royal-wax-mark" aria-hidden>
                {monogram.slice(0, 3)}
            </span>
            <span className="invitation-intro-royal-wax-label">{cta}</span>
        </>
    );

    return (
        <div
            className={cn(
                'invitation-intro-royal absolute inset-0',
                opening && 'invitation-intro-royal--opening',
                compact && 'invitation-intro-royal--compact',
            )}
        >
            <div className="invitation-intro-royal-rod" aria-hidden>
                <span className="invitation-intro-royal-rod-finial invitation-intro-royal-rod-finial--left" />
                <span className="invitation-intro-royal-rod-bar" />
                <span className="invitation-intro-royal-rod-finial invitation-intro-royal-rod-finial--right" />
            </div>

            <div className="invitation-intro-royal-curtain invitation-intro-royal-curtain--left" aria-hidden>
                <span className="invitation-intro-royal-swag" />
            </div>
            <div className="invitation-intro-royal-curtain invitation-intro-royal-curtain--right" aria-hidden>
                <span className="invitation-intro-royal-swag" />
            </div>
            <div className="invitation-intro-royal-fringe" aria-hidden />

            {compact ? null : (
                <canvas ref={canvasRef} className="invitation-intro-royal-particles" aria-hidden />
            )}

            <div className="invitation-intro-royal-top">
                <RoyalTassel />
                <div className="invitation-intro-royal-toran invitation-intro-royal-fade">
                    <p className="invitation-intro-royal-toran-line">{TORAN}</p>
                </div>
                <RoyalTassel delay />
            </div>

            <div className="invitation-intro-royal-stage">
                <RoyalMandala gradId={`royal-gold-${uid}`} glowId={`royal-glow-${uid}`} monogram={monogram} />

                <p className="invitation-intro-royal-kicker invitation-intro-royal-fade invitation-intro-royal-fade--1">
                    Request the honour of your presence
                </p>

                <h2 className="invitation-intro-royal-names invitation-intro-royal-fade invitation-intro-royal-fade--2">
                    {hosts}
                </h2>

                <div
                    className="invitation-intro-royal-rule invitation-intro-royal-fade invitation-intro-royal-fade--2"
                    aria-hidden
                >
                    <span className="invitation-intro-royal-rule-line invitation-intro-royal-rule-line--left" />
                    <span className="invitation-intro-royal-rule-gem" />
                    <span className="invitation-intro-royal-rule-line invitation-intro-royal-rule-line--right" />
                </div>

                {meta ? (
                    <p className="invitation-intro-royal-meta invitation-intro-royal-fade invitation-intro-royal-fade--3">
                        {meta}
                    </p>
                ) : null}

                <div className="invitation-intro-royal-cta invitation-intro-royal-fade invitation-intro-royal-fade--4">
                    {compact ? (
                        <span className="invitation-intro-royal-wax" aria-hidden>
                            {sealBody}
                        </span>
                    ) : (
                        <button
                            type="button"
                            className="invitation-intro-royal-wax"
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
                            {sealBody}
                        </button>
                    )}
                    <span className="invitation-intro-royal-hint">{CURTAIN_HINT}</span>
                </div>
            </div>
        </div>
    );
}
