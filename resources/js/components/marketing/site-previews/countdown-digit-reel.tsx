import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

type CountdownDigitReelProps = {
    value: number;
    /** Minimum digits shown (default 2 → 07). */
    pad?: number;
    className?: string;
    digitClassName?: string;
    style?: CSSProperties;
    /** Kept for existing call sites. */
    stagger?: number;
};

/**
 * Shows the live countdown value immediately.
 * No entrance spin from 0 — that replayed on every second tick.
 */
export function CountdownDigitReel({
    value,
    pad = 2,
    className,
    digitClassName,
    style,
}: CountdownDigitReelProps) {
    const safe = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    const width = Math.max(pad, String(safe).length);
    const text = String(safe).padStart(width, '0');

    return (
        <span
            className={cn('countdown-reel inline-flex items-baseline justify-center tabular-nums', className)}
            style={style}
            aria-label={text}
        >
            <span className={cn('countdown-reel-digit inline-block', digitClassName)}>{text}</span>
        </span>
    );
}
