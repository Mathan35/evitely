import gsap from 'gsap';
import {
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
} from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import {
    buildCalendarMonthWheel,
    normalizeEventDateIso,
    parseEventDate,
    type CalendarMonthModel,
} from '@/lib/calendar-intro-months';
import { cn } from '@/lib/utils';

/**
 * Cinematic editorial calendar open:
 * settle → momentum month scroll → date lock → gold bloom zoom → live event.
 */
export const CALENDAR_OPEN_MS = 7600;
/** Live site peeks as the date zoom portal begins. */
export const CALENDAR_REVEAL_MS = 5600;
export const CALENDAR_OPEN_MS_REDUCED = 240;
export const CALENDAR_REVEAL_MS_REDUCED = 40;

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;

type EventConfig = {
    eventDate: string;
    eventTitle: string;
    hosts: string;
    venue: string;
    schedule: string;
};

function buildEventConfig(content: InvitationIntroContent): EventConfig {
    const eventDate =
        normalizeEventDateIso(content.eventDateIso) ||
        normalizeEventDateIso(content.dateLine) ||
        '2026-12-19';

    return {
        eventDate,
        eventTitle: (content.ceremonyLine || content.coverTitle || 'Celebration').trim(),
        hosts: (content.hostsLine || 'You are invited').trim(),
        venue: (content.placeLine || '').trim(),
        schedule: (content.timeLine || content.dateLongLine || content.dateLine || '').trim(),
    };
}

function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

async function waitForPreload(heroSrc?: string | null): Promise<void> {
    const jobs: Promise<unknown>[] = [];
    if (typeof document !== 'undefined' && document.fonts?.ready) {
        jobs.push(document.fonts.ready.catch(() => undefined));
    }
    if (heroSrc) {
        jobs.push(
            new Promise<void>((resolve) => {
                const img = new Image();
                img.decoding = 'async';
                img.onload = () => resolve();
                img.onerror = () => resolve();
                img.src = heroSrc;
            }),
        );
    }
    await Promise.all(jobs);
}

/** Soft champagne dust — GPU canvas, skipped when reduced-motion. */
function useCalendarDust(enabled: boolean) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!enabled || prefersReducedMotion()) {
            return;
        }
        const canvas = canvasRef.current;
        if (!canvas) {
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
        const particles = Array.from({ length: 52 }, () => ({
            x: 0,
            y: 0,
            r: 0,
            vx: 0,
            vy: 0,
            a: 0,
        }));

        const seed = () => {
            for (const p of particles) {
                p.x = Math.random() * width;
                p.y = Math.random() * height;
                p.r = Math.random() * 1.8 + 0.4;
                p.vx = (Math.random() - 0.5) * 0.28;
                p.vy = -Math.random() * 0.38 - 0.08;
                p.a = Math.random() * 0.55 + 0.15;
            }
        };

        const resize = () => {
            const host = canvas.parentElement;
            const rect = host?.getBoundingClientRect();
            width = Math.max(1, rect?.width || 1);
            height = Math.max(1, rect?.height || 1);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            seed();
        };

        resize();
        const host = canvas.parentElement;
        const observer = typeof ResizeObserver !== 'undefined' && host ? new ResizeObserver(resize) : null;
        observer?.observe(host as Element);

        const tick = () => {
            if (!alive) {
                return;
            }
            ctx.clearRect(0, 0, width, height);
            for (const p of particles) {
                p.x += p.vx;
                p.y += p.vy;
                if (p.y < -8) {
                    p.y = height + 6;
                    p.x = Math.random() * width;
                }
                if (p.x < -8) {
                    p.x = width + 6;
                }
                if (p.x > width + 8) {
                    p.x = -6;
                }
                ctx.beginPath();
                ctx.fillStyle = `rgba(212, 175, 95, ${p.a})`;
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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

function MonthGrid({
    model,
    eventDay,
    isTarget,
    dayRef,
}: {
    model: CalendarMonthModel;
    eventDay: number | null;
    isTarget: boolean;
    dayRef?: (node: HTMLSpanElement | null) => void;
}) {
    return (
        <div className="invitation-intro-calendar-month" data-calendar-month={model.key}>
            <header className="invitation-intro-calendar-month-head">
                <p className="invitation-intro-calendar-month-kicker">{MONTH_SHORT[model.month]}</p>
                <p className="invitation-intro-calendar-month-label">{model.label}</p>
            </header>
            <div className="invitation-intro-calendar-weekdays" aria-hidden>
                {WEEKDAYS.map((day, index) => (
                    <span key={`${day}-${index}`}>{day}</span>
                ))}
            </div>
            <div className="invitation-intro-calendar-grid">
                {model.weeks.map((week, wi) =>
                    week.map((day, di) => {
                        const isEvent = isTarget && day !== null && day === eventDay;
                        if (day === null) {
                            return <span key={`${wi}-${di}`} className="invitation-intro-calendar-cell is-empty" />;
                        }
                        return (
                            <span
                                key={`${wi}-${di}`}
                                ref={isEvent ? dayRef : undefined}
                                className={cn(
                                    'invitation-intro-calendar-cell',
                                    isEvent && 'invitation-intro-calendar-cell--event',
                                )}
                                data-event-day={isEvent ? 'true' : undefined}
                            >
                                {isEvent ? (
                                    <>
                                        <span className="invitation-intro-calendar-cell-glow" aria-hidden />
                                        <span className="invitation-intro-calendar-cell-ring" aria-hidden />
                                        <span className="invitation-intro-calendar-cell-shimmer" aria-hidden />
                                    </>
                                ) : null}
                                <span className="invitation-intro-calendar-cell-num">{day}</span>
                            </span>
                        );
                    }),
                )}
            </div>
        </div>
    );
}

export function InvitationIntroCalendarFx({
    content,
    opening,
    compact,
    onOpen,
    onSkip,
    heroImageSrc,
}: {
    content: InvitationIntroContent;
    opening: boolean;
    compact?: boolean;
    onOpen: () => void;
    onSkip?: () => void;
    heroImageSrc?: string | null;
}) {
    const eventConfig = useMemo(() => buildEventConfig(content), [content]);
    const eventDate = useMemo(() => parseEventDate(eventConfig.eventDate) ?? new Date(2026, 11, 19), [eventConfig.eventDate]);
    const months = useMemo(() => buildCalendarMonthWheel(eventDate), [eventDate]);
    const targetIndex = months.length - 1;
    const eventDay = eventDate.getDate();
    const dateBadge = `${eventDay} ${MONTH_SHORT[eventDate.getMonth()]} ${eventDate.getFullYear()}`;

    const rootRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const cardRef = useRef<HTMLDivElement>(null);
    const metaRef = useRef<HTMLDivElement>(null);
    const maskRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const targetMonthRef = useRef<HTMLDivElement>(null);
    const eventDayRef = useRef<HTMLElement | null>(null);
    const bloomRef = useRef<HTMLDivElement>(null);
    const beaconRef = useRef<HTMLDivElement>(null);
    const whisperRef = useRef<HTMLParagraphElement>(null);
    const timelineRef = useRef<gsap.core.Timeline | null>(null);
    const dustRef = useCalendarDust(!compact);

    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const failSafe = window.setTimeout(() => {
            if (!cancelled) {
                setReady(true);
            }
        }, 1800);

        void waitForPreload(heroImageSrc).then(() => {
            if (!cancelled) {
                setReady(true);
            }
        });

        return () => {
            cancelled = true;
            window.clearTimeout(failSafe);
        };
    }, [heroImageSrc]);

    // Idle breathing while waiting for tap.
    useLayoutEffect(() => {
        if (opening || compact || !ready || prefersReducedMotion()) {
            return;
        }
        const card = cardRef.current;
        if (!card) {
            return;
        }
        const ctx = gsap.context(() => {
            gsap.fromTo(
                card,
                { y: 0, scale: 1 },
                {
                    y: -6,
                    scale: 1.012,
                    duration: 2.8,
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1,
                    force3D: true,
                },
            );
        }, card);
        return () => ctx.revert();
    }, [opening, compact, ready]);

    useLayoutEffect(() => {
        if (!opening || compact || !ready) {
            return;
        }

        const root = rootRef.current;
        const stage = stageRef.current;
        const card = cardRef.current;
        const meta = metaRef.current;
        const mask = maskRef.current;
        const track = trackRef.current;
        const targetMonth = targetMonthRef.current;
        const bloom = bloomRef.current;
        const beacon = beaconRef.current;
        const whisper = whisperRef.current;
        const eventCell = eventDayRef.current;

        if (!root || !stage || !card || !track || !targetMonth || !mask) {
            return;
        }

        if (prefersReducedMotion()) {
            gsap.set([card, root], { opacity: 0, force3D: true });
            return;
        }

        const monthNodes = Array.from(track.querySelectorAll<HTMLElement>('.invitation-intro-calendar-month-slot'));
        const monthHeight = targetMonth.offsetHeight || 1;
        const maskHeight = mask.clientHeight || monthHeight;
        const centeredY = -(targetIndex * monthHeight) + (maskHeight - monthHeight) / 2;

        // Zoom origin from the event date cell relative to the stage.
        let originX = '50%';
        let originY = '48%';
        if (eventCell) {
            const stageBox = stage.getBoundingClientRect();
            const cellBox = eventCell.getBoundingClientRect();
            const ox = ((cellBox.left + cellBox.width / 2 - stageBox.left) / stageBox.width) * 100;
            const oy = ((cellBox.top + cellBox.height / 2 - stageBox.top) / stageBox.height) * 100;
            originX = `${Math.min(88, Math.max(12, ox)).toFixed(2)}%`;
            originY = `${Math.min(88, Math.max(12, oy)).toFixed(2)}%`;
        }

        const updateDrumDepth = () => {
            const y = Number(gsap.getProperty(track, 'y')) || 0;
            monthNodes.forEach((node, index) => {
                const center = -(index * monthHeight) + (maskHeight - monthHeight) / 2;
                const dist = Math.abs(y - center) / monthHeight;
                const opacity = gsap.utils.clamp(0.22, 1, 1 - dist * 0.55);
                const scale = gsap.utils.clamp(0.86, 1, 1 - dist * 0.12);
                gsap.set(node, { opacity, scale, force3D: true });
            });
        };

        const ctx = gsap.context(() => {
            gsap.killTweensOf(card);
            gsap.set(card, { opacity: 1, y: 0, scale: 1, force3D: true });
            gsap.set(track, { y: 0, force3D: true });
            gsap.set(stage, { scale: 1, opacity: 1, transformOrigin: `${originX} ${originY}`, force3D: true });
            gsap.set(monthNodes, { opacity: 1, scale: 1, force3D: true });
            gsap.set(bloom, { opacity: 0, scale: 0.4, force3D: true });
            gsap.set(beacon, { opacity: 0, scale: 0.6, force3D: true });
            gsap.set(whisper, { opacity: 0, y: 10, force3D: true });
            updateDrumDepth();

            const eventParts = targetMonth.querySelectorAll(
                '.invitation-intro-calendar-cell--event, .invitation-intro-calendar-cell-ring, .invitation-intro-calendar-cell-shimmer',
            );
            const otherDays = targetMonth.querySelectorAll('.invitation-intro-calendar-cell:not(.invitation-intro-calendar-cell--event):not(.is-empty)');

            const tl = gsap.timeline({
                defaults: { ease: 'power2.out' },
            });

            // Beat 1 — establishing hold + focus tighten
            tl.to(card, { scale: 1.02, duration: 0.7, ease: 'power2.out', force3D: true }, 0);
            tl.to(mask, { scale: 1.02, duration: 0.7, ease: 'power2.out', force3D: true }, 0);

            // Beat 2 — titles soften while the drum becomes the hero
            if (meta) {
                tl.to(meta, { opacity: 0.35, y: -8, duration: 0.55, ease: 'power2.inOut', force3D: true }, 0.55);
            }

            // Beat 3 — cinematic momentum scroll through months
            tl.to(
                track,
                {
                    y: centeredY,
                    duration: 3.15,
                    ease: 'power4.inOut',
                    force3D: true,
                    onUpdate: updateDrumDepth,
                },
                0.85,
            );

            // Soft overshoot settle
            tl.to(
                track,
                {
                    y: centeredY - 10,
                    duration: 0.28,
                    ease: 'power2.out',
                    force3D: true,
                    onUpdate: updateDrumDepth,
                },
                4.0,
            );
            tl.to(
                track,
                {
                    y: centeredY,
                    duration: 0.42,
                    ease: 'power3.out',
                    force3D: true,
                    onUpdate: updateDrumDepth,
                },
                4.28,
            );

            // Beat 4 — date lock-in
            tl.to(otherDays, { opacity: 0.22, duration: 0.45, ease: 'power2.out', force3D: true }, 4.55);
            tl.fromTo(
                eventParts,
                { scale: 1 },
                {
                    scale: 1.22,
                    duration: 0.35,
                    ease: 'power2.out',
                    yoyo: true,
                    repeat: 1,
                    force3D: true,
                    transformOrigin: '50% 50%',
                },
                4.65,
            );
            tl.to(
                targetMonth.querySelectorAll('.invitation-intro-calendar-cell-shimmer'),
                {
                    opacity: 1,
                    duration: 0.2,
                    ease: 'none',
                },
                4.7,
            );
            tl.to(
                targetMonth.querySelectorAll('.invitation-intro-calendar-cell-shimmer'),
                {
                    x: '140%',
                    duration: 0.75,
                    ease: 'power2.inOut',
                    force3D: true,
                },
                4.75,
            );
            tl.to(whisper, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', force3D: true }, 5.05);
            tl.to(beacon, { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out', force3D: true }, 5.15);

            // Beat 5 — zoom portal into the date, then into the live event
            if (meta) {
                tl.to(meta, { opacity: 0, duration: 0.35, force3D: true }, 5.45);
            }
            tl.to(whisper, { opacity: 0, duration: 0.3, force3D: true }, 5.5);
            tl.to(
                bloom,
                {
                    opacity: 0.95,
                    scale: 1.35,
                    duration: 1.35,
                    ease: 'power3.in',
                    force3D: true,
                },
                5.55,
            );
            tl.to(
                stage,
                {
                    scale: 14,
                    duration: 1.55,
                    ease: 'power4.in',
                    force3D: true,
                    transformOrigin: `${originX} ${originY}`,
                },
                5.6,
            );
            tl.to(
                card,
                {
                    opacity: 0,
                    duration: 0.55,
                    ease: 'power2.in',
                    force3D: true,
                },
                6.55,
            );
            tl.to(
                root,
                {
                    opacity: 0,
                    duration: 0.55,
                    ease: 'power1.in',
                    force3D: true,
                },
                6.85,
            );

            timelineRef.current = tl;
        }, root);

        return () => {
            timelineRef.current?.kill();
            timelineRef.current = null;
            ctx.revert();
        };
    }, [opening, compact, ready, targetIndex]);

    function handleSkip(event: ReactPointerEvent<HTMLButtonElement>): void {
        event.stopPropagation();
        timelineRef.current?.progress(1);
        onSkip?.();
    }

    if (compact) {
        const target = months[targetIndex];
        return (
            <div className="invitation-intro-calendar invitation-intro-calendar--compact absolute inset-0">
                <div className="invitation-intro-calendar-card invitation-intro-calendar-card--compact">
                    <div className="invitation-intro-calendar-card-frame">
                        <div className="invitation-intro-calendar-mask">
                            <div className="invitation-intro-calendar-track">
                                <div className="invitation-intro-calendar-month-slot invitation-intro-calendar-month-slot--target">
                                    {target ? <MonthGrid model={target} eventDay={eventDay} isTarget /> : null}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            ref={rootRef}
            className={cn(
                'invitation-intro-calendar absolute inset-0',
                opening && 'invitation-intro-calendar--opening',
                ready && 'invitation-intro-calendar--ready',
            )}
        >
            <div className="invitation-intro-calendar-linen" aria-hidden />
            <div className="invitation-intro-calendar-aurora" aria-hidden />
            <canvas ref={dustRef} className="invitation-intro-calendar-dust" aria-hidden />
            <div className="invitation-intro-calendar-vignette" aria-hidden />
            <div ref={bloomRef} className="invitation-intro-calendar-bloom" aria-hidden />

            <div ref={stageRef} className="invitation-intro-calendar-stage">
                <div
                    ref={cardRef}
                    className={cn(
                        'invitation-intro-calendar-card',
                        !opening && ready && 'invitation-intro-calendar-card--idle',
                    )}
                >
                    <div className="invitation-intro-calendar-card-frame">
                        <div ref={metaRef} className="invitation-intro-calendar-meta">
                            <p className="invitation-intro-calendar-eyebrow">{eventConfig.eventTitle}</p>
                            <h2 className="invitation-intro-calendar-hosts">{eventConfig.hosts}</h2>
                            {eventConfig.venue ? <p className="invitation-intro-calendar-venue">{eventConfig.venue}</p> : null}
                        </div>

                        <div ref={maskRef} className="invitation-intro-calendar-mask">
                            <div className="invitation-intro-calendar-mask-fade invitation-intro-calendar-mask-fade--top" aria-hidden />
                            <div className="invitation-intro-calendar-mask-fade invitation-intro-calendar-mask-fade--bottom" aria-hidden />
                            <div ref={trackRef} className="invitation-intro-calendar-track">
                                {months.map((model, index) => {
                                    const isTarget = index === targetIndex;
                                    return (
                                        <div
                                            key={model.key}
                                            ref={isTarget ? targetMonthRef : undefined}
                                            className={cn(
                                                'invitation-intro-calendar-month-slot',
                                                isTarget && 'invitation-intro-calendar-month-slot--target',
                                            )}
                                        >
                                            <MonthGrid
                                                model={model}
                                                eventDay={eventDay}
                                                isTarget={isTarget}
                                                dayRef={
                                                    isTarget
                                                        ? (node) => {
                                                              eventDayRef.current = node;
                                                          }
                                                        : undefined
                                                }
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <p ref={whisperRef} className="invitation-intro-calendar-whisper" aria-hidden>
                            The day we meet
                        </p>

                        <div ref={beaconRef} className="invitation-intro-calendar-beacon" aria-hidden>
                            <span>{dateBadge}</span>
                        </div>

                        {!opening ? (
                            <button
                                type="button"
                                className="invitation-intro-calendar-open"
                                aria-label={content.openHint || 'Open invitation'}
                                disabled={!ready}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    if (ready) {
                                        onOpen();
                                    }
                                }}
                            >
                                <span className="invitation-intro-calendar-open-sheen" aria-hidden />
                                <span>{ready ? content.openCta || 'Open invitation' : 'Preparing'}</span>
                            </button>
                        ) : null}

                        {eventConfig.schedule && !opening ? (
                            <p className="invitation-intro-calendar-schedule">{eventConfig.schedule}</p>
                        ) : null}
                    </div>
                </div>
            </div>

            <button type="button" className="invitation-intro-calendar-skip" onClick={handleSkip}>
                Skip intro
            </button>
        </div>
    );
}
