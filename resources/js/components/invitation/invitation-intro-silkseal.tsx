import { useEffect, useRef, useState } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

/** Matches HTML: seal break → flap open @260ms → dismiss @1950ms. */
export const SILKSEAL_OPEN_MS = 1950;
/** Live site peeks once the letter card begins to rise. */
export const SILKSEAL_REVEAL_MS = 520;

const HINT = 'Tap the golden wax seal to unseal your invitation';

type Dust = {
    x: number;
    y: number;
    r: number;
    vx: number;
    vy: number;
    alpha: number;
};

function silkMonogram(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    return compact || '\u00b7';
}

/** Ambient golden dust — skipped for compact thumbs and prefers-reduced-motion. */
function useSilkDust(enabled: boolean) {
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
        const particles: Dust[] = [];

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
        for (let i = 0; i < 45; i += 1) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: Math.random() * 2 + 0.6,
                vx: (Math.random() - 0.5) * 0.35,
                vy: -Math.random() * 0.45 - 0.12,
                alpha: Math.random() * 0.65 + 0.2,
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
            for (const p of particles) {
                p.x += p.vx;
                p.y += p.vy;
                if (p.y < -10) {
                    p.y = height + 10;
                }
                if (p.x < -10) {
                    p.x = width + 10;
                }
                if (p.x > width + 10) {
                    p.x = -10;
                }
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(248, 223, 163, ${p.alpha})`;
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

export function InvitationIntroSilksealFx({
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
    const canvasRef = useSilkDust(!compact);
    const [envelopeOpened, setEnvelopeOpened] = useState(false);
    const hosts = (content.hostsLine || '').trim() || 'You are invited';
    const dateLabel = (content.dateLongLine || content.dateLine || '').trim();
    const placeLabel = (content.placeLine || '').trim();
    const meta = [dateLabel, placeLabel].filter(Boolean).join(' \u2022 ');
    const monogram = silkMonogram(content.initials);
    const topCaption =
        (content.inviteLine || '').trim() ||
        (content.hostsLine
            ? `A Personal Invitation From The Families of ${content.hostsLine}`
            : 'A Personal Invitation');
    const ariaLabel = (content.openHint || HINT).trim() || HINT;

    useEffect(() => {
        if (!opening) {
            setEnvelopeOpened(false);
            return;
        }
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (media.matches) {
            setEnvelopeOpened(true);
            return;
        }
        const timer = window.setTimeout(() => setEnvelopeOpened(true), 260);
        return () => window.clearTimeout(timer);
    }, [opening]);

    return (
        <div
            className={cn(
                'invitation-intro-silkseal absolute inset-0',
                opening && 'invitation-intro-silkseal--seal-broken',
                envelopeOpened && 'invitation-intro-silkseal--opened',
                compact && 'invitation-intro-silkseal--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Wedding Invitation Envelope"
        >
            <div className="invitation-intro-silkseal-halo" aria-hidden />

            {compact ? null : (
                <canvas ref={canvasRef} className="invitation-intro-silkseal-particles" aria-hidden />
            )}

            <div
                className={cn(
                    'invitation-intro-silkseal-caption invitation-intro-silkseal-caption--top',
                    opening && 'invitation-intro-silkseal-caption--hide',
                )}
            >
                <p className="invitation-intro-silkseal-caption-kicker">{topCaption}</p>
            </div>

            <div className="invitation-intro-silkseal-stage">
                <div className="invitation-intro-silkseal-back" aria-hidden />

                <div className="invitation-intro-silkseal-letter">
                    <p className="invitation-intro-silkseal-letter-kicker">Save The Date</p>
                    <h2 className="invitation-intro-silkseal-letter-names">{hosts}</h2>
                    <div className="invitation-intro-silkseal-letter-rule" aria-hidden />
                    {meta ? <p className="invitation-intro-silkseal-letter-meta">{meta}</p> : null}
                </div>

                <div className="invitation-intro-silkseal-pocket" aria-hidden />
                <div className="invitation-intro-silkseal-bottom" aria-hidden />
                <div className="invitation-intro-silkseal-top" aria-hidden>
                    <div className="invitation-intro-silkseal-top-face" />
                </div>

                {compact ? (
                    <span className="invitation-intro-silkseal-wax" aria-hidden>
                        <span className="invitation-intro-silkseal-wax-pulse" />
                        <span className="invitation-intro-silkseal-wax-mono">{monogram}</span>
                        <span className="invitation-intro-silkseal-wax-tap">Tap Seal</span>
                    </span>
                ) : (
                    <button
                        type="button"
                        className="invitation-intro-silkseal-wax"
                        aria-label={`Break Wax Seal and Open Invitation. ${ariaLabel}`}
                        data-ripple="off"
                        disabled={opening}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (!opening) {
                                onOpen();
                            }
                        }}
                    >
                        <span className="invitation-intro-silkseal-wax-pulse" aria-hidden />
                        <span className="invitation-intro-silkseal-wax-mono">{monogram}</span>
                        <span className="invitation-intro-silkseal-wax-tap">Tap Seal</span>
                    </button>
                )}
            </div>

            <div
                className={cn(
                    'invitation-intro-silkseal-caption invitation-intro-silkseal-caption--bottom',
                    opening && 'invitation-intro-silkseal-caption--hide',
                )}
            >
                <p className="invitation-intro-silkseal-caption-hint">{HINT}</p>
            </div>
        </div>
    );
}
