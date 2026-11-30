import type { CSSProperties } from 'react';
import { useInvitationCopy } from '@/hooks/use-invitation-copy';
import { COUNTDOWN_BRIDE_SRC, COUNTDOWN_GROOM_SRC } from '@/lib/countdown-timer-styles';
import { cn } from '@/lib/utils';

const CELEBRATE_ICON_SRC = '/images/celebrate-popper.png';

const CONFETTI = ['#c9963a', '#c02040', '#e08a20', '#f0d078', '#6a9b7a', '#d4a574'] as const;

type CountdownCompleteProps = {
    dateLabel?: string | null;
    year?: string | null;
    /** Optional host line under the date. */
    hosts?: string | null;
    /** Show wedding couple cartoons (default true for wedding timer). */
    showCouple?: boolean;
    leftSrc?: string;
    rightSrc?: string;
    compact?: boolean;
    desktop?: boolean;
    className?: string;
    style?: CSSProperties;
};

/**
 * Replaces the live countdown once the event time has passed —
 * festive completed state with celebration accents.
 * Couple art stays behind the copy so the date stays readable.
 */
export function CountdownComplete({
    dateLabel,
    year,
    hosts,
    showCouple = true,
    leftSrc = COUNTDOWN_GROOM_SRC,
    rightSrc = COUNTDOWN_BRIDE_SRC,
    compact = false,
    desktop = false,
    className,
    style,
}: CountdownCompleteProps) {
    const ui = useInvitationCopy();
    const heading = (dateLabel || '').replace(/ 20\d{2}$/, '').trim() || ui.today;

    return (
        <div
            className={cn(
                'countdown-complete relative mx-auto w-full max-w-full text-center',
                showCouple && (compact ? 'min-h-[11rem]' : desktop ? 'min-h-[14.5rem]' : 'min-h-[13rem]'),
                className,
            )}
            style={style}
            aria-live="polite"
        >
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
                {CONFETTI.map((color, index) => (
                    <span
                        key={color + index}
                        className="countdown-complete-dot absolute"
                        style={{
                            left: `${8 + ((index * 15) % 84)}%`,
                            top: `${10 + ((index * 19) % 70)}%`,
                            background: color,
                            animationDelay: `${index * 0.22}s`,
                        }}
                    />
                ))}
            </div>

            {showCouple ? (
                <div
                    className={cn(
                        'pointer-events-none absolute inset-x-0 bottom-0 z-0 flex items-end justify-between px-1 sm:px-3',
                        compact ? 'h-[7.5rem]' : desktop ? 'h-[11rem]' : 'h-[9.5rem]',
                    )}
                    aria-hidden
                >
                    <div className="countdown-cartoon countdown-complete-glow countdown-complete-couple relative -translate-x-1 opacity-[0.42] sm:opacity-[0.48]">
                        <span className="countdown-spark countdown-spark-a" />
                        <span className="countdown-spark countdown-spark-b" />
                        <img
                            src={leftSrc}
                            alt=""
                            draggable={false}
                            className={cn(
                                'countdown-cartoon-img object-contain object-bottom select-none',
                                compact ? 'h-[6.5rem] w-auto' : desktop ? 'h-[10rem] w-auto' : 'h-[8.5rem] w-auto',
                            )}
                        />
                    </div>
                    <div
                        className="countdown-cartoon countdown-complete-glow countdown-complete-couple relative translate-x-1 opacity-[0.42] sm:opacity-[0.48]"
                        style={{ animationDelay: '0.35s' }}
                    >
                        <span className="countdown-spark countdown-spark-c" />
                        <img
                            src={rightSrc}
                            alt=""
                            draggable={false}
                            className={cn(
                                'countdown-cartoon-img object-contain object-bottom select-none',
                                compact ? 'h-[6.5rem] w-auto' : desktop ? 'h-[10rem] w-auto' : 'h-[8.5rem] w-auto',
                            )}
                        />
                    </div>
                </div>
            ) : null}

            <div
                className={cn(
                    'relative z-[2] mx-auto flex w-full max-w-lg flex-col items-center',
                    compact ? 'px-2 pt-1 pb-2' : 'px-4 pt-1 pb-2',
                )}
            >
                <div
                    className={cn(
                        'countdown-complete-copy w-full min-w-0',
                        'bg-[linear-gradient(180deg,rgba(255,252,247,0.94),rgba(255,250,244,0.82))]',
                        'shadow-[0_18px_40px_-28px_rgba(40,24,12,0.35)] ring-1 ring-[rgba(43,36,28,0.06)] backdrop-blur-[2px]',
                        compact
                            ? 'rounded-[1rem] px-2.5 py-3'
                            : 'rounded-[1.35rem] px-4 py-4 sm:px-6 sm:py-5',
                    )}
                >
                    <p
                        className={cn(
                            'countdown-complete-eyebrow text-[#c9963a] uppercase',
                            compact
                                ? 'text-[8px] leading-tight tracking-[0.14em]'
                                : 'text-[10px] tracking-[0.28em] sm:tracking-[0.34em]',
                        )}
                    >
                        {ui.celebrated}
                    </p>

                    {compact ? (
                        <div className="mt-2.5 flex flex-col items-center gap-1.5">
                            <div className="flex items-center justify-center gap-2">
                                <img
                                    src={CELEBRATE_ICON_SRC}
                                    alt=""
                                    draggable={false}
                                    className="countdown-complete-popper h-6 w-6 select-none object-contain drop-shadow-[0_3px_8px_rgba(40,24,12,0.18)]"
                                />
                                <img
                                    src={CELEBRATE_ICON_SRC}
                                    alt=""
                                    draggable={false}
                                    className="countdown-complete-popper h-6 w-6 scale-x-[-1] select-none object-contain drop-shadow-[0_3px_8px_rgba(40,24,12,0.18)]"
                                />
                            </div>
                            <p className="countdown-complete-heading w-full min-w-0 px-0.5 font-serif text-[1.05rem] leading-snug font-light text-balance text-[var(--w-ink,#2b241c)]">
                                {heading}
                                {year ? <span className="mt-0.5 block text-[0.85em] opacity-80">{year}</span> : null}
                            </p>
                        </div>
                    ) : (
                        <div className="mx-auto mt-3 flex max-w-md items-center justify-center gap-3">
                            <img
                                src={CELEBRATE_ICON_SRC}
                                alt=""
                                draggable={false}
                                className="countdown-complete-popper h-11 w-11 shrink-0 select-none object-contain drop-shadow-[0_4px_10px_rgba(40,24,12,0.2)]"
                            />
                            <p className="countdown-complete-heading min-w-0 flex-1 font-serif text-[1.7rem] leading-tight font-light text-balance text-[var(--w-ink,#2b241c)] sm:text-[1.85rem]">
                                {heading}
                                {year ? <span className="mt-1 block opacity-80">{year}</span> : null}
                            </p>
                            <img
                                src={CELEBRATE_ICON_SRC}
                                alt=""
                                draggable={false}
                                className="countdown-complete-popper h-11 w-11 shrink-0 scale-x-[-1] select-none object-contain drop-shadow-[0_4px_10px_rgba(40,24,12,0.2)]"
                            />
                        </div>
                    )}

                    {hosts ? (
                        <p
                            className={cn(
                                'countdown-complete-hosts text-[var(--w-muted,#8a7468)] uppercase',
                                compact
                                    ? 'mt-2 text-[9px] leading-snug tracking-[0.1em]'
                                    : 'mt-3 text-[11px] tracking-[0.18em]',
                            )}
                        >
                            {hosts}
                        </p>
                    ) : null}

                    <p
                        className={cn(
                            'countdown-complete-message mx-auto text-pretty text-[var(--w-ink,#2b241c)]/80',
                            compact ? 'mt-2.5 max-w-none text-[11px] leading-snug' : 'mt-4 max-w-sm text-base',
                        )}
                    >
                        The day is here — thank you for celebrating with us.
                    </p>
                </div>

                {!showCouple ? (
                    <div className={cn('relative mx-auto', compact ? 'mt-4' : 'mt-6')}>
                        <span className="countdown-complete-burst" aria-hidden />
                    </div>
                ) : (
                    <div
                        className={cn('w-full', compact ? 'h-10' : desktop ? 'h-14' : 'h-12')}
                        aria-hidden
                    />
                )}
            </div>
        </div>
    );
}
