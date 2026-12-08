import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

/** Matches HTML: unlock → slabs part @280ms → dismiss @1720ms. */
export const PRISM_OPEN_MS = 1720;
/** Live site peeks as the diagonal shutters begin parting. */
export const PRISM_REVEAL_MS = 420;

const HINT = 'Tap the compass seal to reveal the celebration';
const DEFAULT_OCCASION = 'An Evening of Celebration \u2022 Universal Event Pass';

type Dust = {
    x: number;
    y: number;
    r: number;
    vx: number;
    vy: number;
    alpha: number;
    phase: number;
};

function prismMonogram(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    if (!compact) {
        return '\u00b7';
    }
    // Prefer spaced ampersand form when initials are like "A&D" or "AD"
    if (compact.includes('&')) {
        return compact.replace(/&/g, ' & ');
    }
    if (compact.length === 2) {
        return `${compact[0]} & ${compact[1]}`;
    }
    return compact;
}

function sealDateLabel(dateLine?: string | null, dateLong?: string | null): string {
    const raw = (dateLine || dateLong || '').trim();
    if (!raw) {
        return '';
    }
    // Prefer compact dotted form if digits exist
    const digits = raw.replace(/[^\d]/g, '');
    if (digits.length >= 6) {
        const d = digits.slice(0, 2);
        const m = digits.slice(2, 4);
        const y = digits.slice(-2);
        return `${d} \u2022 ${m} \u2022 ${y}`;
    }
    return raw.toUpperCase();
}

/** Twinkling starlight dust — skipped for compact thumbs and prefers-reduced-motion. */
function usePrismDust(enabled: boolean) {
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
        for (let i = 0; i < 64; i += 1) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: Math.random() * 2.2 + 0.6,
                vx: (Math.random() - 0.5) * 0.4,
                vy: -Math.random() * 0.5 - 0.14,
                alpha: Math.random() * 0.7 + 0.2,
                phase: Math.random() * Math.PI * 2,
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
                const pulse = 0.65 + 0.35 * Math.sin(now * 0.003 + p.phase);
                const a = p.alpha * pulse;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 213, 179, ${a})`;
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

export function InvitationIntroPrismFx({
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
    const canvasRef = usePrismDust(!compact);
    const [parting, setParting] = useState(false);

    const monogram = prismMonogram(content.initials);
    const dateSeal = sealDateLabel(content.dateLine, content.dateLongLine);
    const occasion =
        (content.ceremonyLine || content.inviteLine || '').trim() || DEFAULT_OCCASION;
    const suppliedCta = (content.openCta || '').trim();
    const cta = !suppliedCta || suppliedCta.toLowerCase() === 'open' ? 'Open' : suppliedCta;
    const ariaLabel = (content.openHint || HINT).trim() || HINT;

    useEffect(() => {
        if (!opening) {
            setParting(false);
            if (stageRef.current) {
                stageRef.current.style.transform = '';
            }
            return;
        }
        if (stageRef.current) {
            stageRef.current.style.transform = '';
        }
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (media.matches) {
            setParting(true);
            return;
        }
        const timer = window.setTimeout(() => setParting(true), 280);
        return () => window.clearTimeout(timer);
    }, [opening]);

    function onPointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
        if (opening || compact || !stageRef.current) {
            return;
        }
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (media.matches) {
            return;
        }
        const nx = (event.clientX / window.innerWidth - 0.5) * 14;
        const ny = (event.clientY / window.innerHeight - 0.5) * -14;
        stageRef.current.style.transform = `perspective(900px) rotateY(${nx.toFixed(2)}deg) rotateX(${ny.toFixed(2)}deg)`;
    }

    function onPointerLeave(): void {
        if (opening || !stageRef.current) {
            return;
        }
        stageRef.current.style.transform = '';
    }

    const sealBody = (
        <>
            <span className="invitation-intro-prism-halo" aria-hidden />
            {dateSeal ? (
                <span className="invitation-intro-prism-seal-date">{dateSeal}</span>
            ) : null}
            <span className="invitation-intro-prism-seal-mono">{monogram}</span>
            <span className="invitation-intro-prism-seal-cta">{cta}</span>
        </>
    );

    return (
        <div
            ref={rootRef}
            className={cn(
                'invitation-intro-prism absolute inset-0',
                opening && 'invitation-intro-prism--unlocked',
                parting && 'invitation-intro-prism--parting',
                compact && 'invitation-intro-prism--compact',
            )}
            role="dialog"
            aria-modal={!compact || undefined}
            aria-label="Event Invitation Entrance"
            onPointerMove={compact ? undefined : onPointerMove}
            onPointerLeave={compact ? undefined : onPointerLeave}
        >
            <div className="invitation-intro-prism-glow" aria-hidden />
            <div className="invitation-intro-prism-beam" aria-hidden />

            <div className="invitation-intro-prism-slab invitation-intro-prism-slab--top" aria-hidden>
                <svg className="invitation-intro-prism-slab-mark invitation-intro-prism-slab-mark--tl" viewBox="0 0 140 140">
                    <line x1="0" y1="0" x2="130" y2="0" stroke="#ffd5b3" strokeWidth="1.2" />
                    <line x1="0" y1="0" x2="0" y2="130" stroke="#ffd5b3" strokeWidth="1.2" />
                    <line
                        x1="16"
                        y1="16"
                        x2="96"
                        y2="16"
                        stroke="#e3a878"
                        strokeWidth="0.9"
                        strokeDasharray="4 4"
                    />
                    <line
                        x1="16"
                        y1="16"
                        x2="16"
                        y2="96"
                        stroke="#e3a878"
                        strokeWidth="0.9"
                        strokeDasharray="4 4"
                    />
                </svg>
            </div>

            <div className="invitation-intro-prism-slab invitation-intro-prism-slab--bottom" aria-hidden>
                <svg className="invitation-intro-prism-slab-mark invitation-intro-prism-slab-mark--br" viewBox="0 0 140 140">
                    <line x1="10" y1="140" x2="140" y2="140" stroke="#ffd5b3" strokeWidth="1.2" />
                    <line x1="140" y1="10" x2="140" y2="140" stroke="#ffd5b3" strokeWidth="1.2" />
                    <line
                        x1="44"
                        y1="124"
                        x2="124"
                        y2="124"
                        stroke="#e3a878"
                        strokeWidth="0.9"
                        strokeDasharray="4 4"
                    />
                    <line
                        x1="124"
                        y1="44"
                        x2="124"
                        y2="124"
                        stroke="#e3a878"
                        strokeWidth="0.9"
                        strokeDasharray="4 4"
                    />
                </svg>
            </div>

            {compact ? null : (
                <canvas ref={canvasRef} className="invitation-intro-prism-particles" aria-hidden />
            )}

            <div
                className={cn(
                    'invitation-intro-prism-caption invitation-intro-prism-caption--top',
                    opening && 'invitation-intro-prism-caption--hide',
                )}
            >
                <p className="invitation-intro-prism-caption-kicker">{occasion}</p>
            </div>

            <div ref={stageRef} className="invitation-intro-prism-stage">
                <svg className="invitation-intro-prism-ring invitation-intro-prism-ring--outer" viewBox="0 0 400 400" aria-hidden>
                    <circle cx="200" cy="200" r="190" fill="none" stroke="rgba(255,213,179,0.38)" strokeWidth="1" />
                    <circle
                        cx="200"
                        cy="200"
                        r="178"
                        fill="none"
                        stroke="rgba(227,168,120,0.68)"
                        strokeWidth="1.5"
                        strokeDasharray="3 7"
                    />
                    <polygon points="200,8 210,24 200,40 190,24" fill="rgba(255,213,179,0.65)" />
                    <polygon points="200,360 210,376 200,392 190,376" fill="rgba(255,213,179,0.65)" />
                    <polygon points="8,200 24,190 40,200 24,210" fill="rgba(255,213,179,0.65)" />
                    <polygon points="360,200 376,190 392,200 376,210" fill="rgba(255,213,179,0.65)" />
                </svg>

                <svg className="invitation-intro-prism-ring invitation-intro-prism-ring--inner" viewBox="0 0 300 300" aria-hidden>
                    <polygon
                        points="150,12 270,81 270,219 150,288 30,219 30,81"
                        fill="none"
                        stroke="rgba(227,168,120,0.55)"
                        strokeWidth="1.2"
                    />
                    <polygon
                        points="150,12 270,81 270,219 150,288 30,219 30,81"
                        transform="rotate(30 150 150)"
                        fill="none"
                        stroke="rgba(255,213,179,0.5)"
                        strokeWidth="1"
                    />
                </svg>

                {compact ? (
                    <span className="invitation-intro-prism-seal" aria-hidden>
                        {sealBody}
                    </span>
                ) : (
                    <button
                        type="button"
                        className="invitation-intro-prism-seal"
                        aria-label={`Part Diagonal Slabs and Open Event Invitation. ${ariaLabel}`}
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
            </div>

            <div
                className={cn(
                    'invitation-intro-prism-caption invitation-intro-prism-caption--bottom',
                    opening && 'invitation-intro-prism-caption--hide',
                )}
            >
                <p className="invitation-intro-prism-caption-hint">{HINT}</p>
            </div>
        </div>
    );
}
