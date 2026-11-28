import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

type CountdownDigitReelProps = {
    value: number;
    /** Minimum digits shown (default 2 → 07). */
    pad?: number;
    className?: string;
    digitClassName?: string;
    style?: CSSProperties;
    /** Stagger delay index among sibling units (days=0 … seconds=3). */
    stagger?: number;
};

function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Product-style odometer digits.
 * - On mount: spins 0 → live value with staggered columns
 * - On tick: rolls only the digits that change
 * Always driven by real countdown values (never zeros the data).
 */
export function CountdownDigitReel({
    value,
    pad = 2,
    className,
    digitClassName,
    style,
    stagger = 0,
}: CountdownDigitReelProps) {
    const safe = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    const width = Math.max(pad, String(safe).length);
    const text = String(safe).padStart(width, '0');
    const chars = text.split('');

    return (
        <span
            className={cn('countdown-reel inline-flex items-baseline justify-center gap-[0.02em]', className)}
            style={style}
            aria-label={text}
        >
            {chars.map((char, index) => (
                <CountdownReelColumn
                    key={`${width}-${index}`}
                    digit={Number(char)}
                    className={digitClassName}
                    delayMs={stagger * 110 + index * 70}
                />
            ))}
        </span>
    );
}

function CountdownReelColumn({
    digit,
    className,
    delayMs,
}: {
    digit: number;
    className?: string;
    delayMs: number;
}) {
    const reduced = prefersReducedMotion();
    const [display, setDisplay] = useState(reduced ? digit : 0);
    const [spinning, setSpinning] = useState(false);
    const entered = useRef(reduced);
    const shown = useRef(reduced ? digit : 0);

    // Entrance spin 0 → target
    useEffect(() => {
        if (reduced) {
            setDisplay(digit);
            entered.current = true;
            shown.current = digit;
            return;
        }

        let cancelled = false;
        let intervalId = 0;

        const startId = window.setTimeout(() => {
            if (cancelled) {
                return;
            }
            const to = digit;
            const steps = 10 + to;
            let step = 0;
            setSpinning(true);

            intervalId = window.setInterval(() => {
                if (cancelled) {
                    window.clearInterval(intervalId);
                    return;
                }
                step += 1;
                setDisplay(step % 10);
                if (step >= steps) {
                    window.clearInterval(intervalId);
                    setDisplay(to);
                    setSpinning(false);
                    shown.current = to;
                    entered.current = true;
                }
            }, 38);
        }, delayMs);

        return () => {
            cancelled = true;
            window.clearTimeout(startId);
            window.clearInterval(intervalId);
        };
        // Entrance only — live updates handled separately.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Live tick roll when digit changes after entrance
    useEffect(() => {
        if (!entered.current) {
            return;
        }
        if (shown.current === digit) {
            return;
        }
        if (reduced) {
            setDisplay(digit);
            shown.current = digit;
            return;
        }

        let cancelled = false;
        const from = shown.current;
        const to = digit;
        let step = 0;
        // Shortest forward distance on a 0–9 wheel
        const forward = (to - from + 10) % 10 || 10;
        setSpinning(true);

        const intervalId = window.setInterval(() => {
            if (cancelled) {
                window.clearInterval(intervalId);
                return;
            }
            step += 1;
            setDisplay((from + step) % 10);
            if (step >= forward) {
                window.clearInterval(intervalId);
                setDisplay(to);
                setSpinning(false);
                shown.current = to;
            }
        }, 40);

        const settleId = window.setTimeout(() => {
            if (!cancelled) {
                setDisplay(to);
                setSpinning(false);
                shown.current = to;
            }
        }, forward * 40 + 40);

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
            window.clearTimeout(settleId);
        };
    }, [digit, reduced]);

    return (
        <span
            className={cn(
                'countdown-reel-slot relative inline-block overflow-hidden align-baseline',
                spinning && 'countdown-reel-slot--spinning',
            )}
        >
            <span
                className={cn(
                    'countdown-reel-digit inline-block tabular-nums will-change-transform',
                    spinning && 'countdown-reel-digit--spin',
                    className,
                )}
            >
                {display}
            </span>
        </span>
    );
}
