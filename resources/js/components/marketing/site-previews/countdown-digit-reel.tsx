import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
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

type SlotProps = {
    digit: string;
    className?: string;
    reduceMotion: boolean;
    staggerMs: number;
};

/**
 * One digit window — on change, previous digit reels up and the next settles in.
 * GPU-only (`transform` / `opacity` / `clip-path`).
 */
function DigitSlot({ digit, className, reduceMotion, staggerMs }: SlotProps) {
    const viewportRef = useRef<HTMLSpanElement>(null);
    const stackRef = useRef<HTMLSpanElement>(null);
    const prevDigit = useRef(digit);
    const shown = useRef(digit);

    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        const stack = stackRef.current;
        if (!viewport || !stack) {
            return;
        }

        if (digit === prevDigit.current) {
            stack.textContent = digit;
            gsap.set(stack, { yPercent: 0, clearProps: 'transform' });
            return;
        }

        const from = prevDigit.current;
        prevDigit.current = digit;

        if (reduceMotion) {
            stack.textContent = digit;
            shown.current = digit;
            gsap.set(stack, { yPercent: 0, clearProps: 'transform' });
            return;
        }

        // Build old → new column, then reel up one line.
        stack.replaceChildren();
        const oldEl = document.createElement('span');
        oldEl.className = cn('countdown-reel-digit-line block', className);
        oldEl.textContent = from;
        const newEl = document.createElement('span');
        newEl.className = cn('countdown-reel-digit-line block', className);
        newEl.textContent = digit;
        stack.append(oldEl, newEl);

        const ctx = gsap.context(() => {
            gsap.set(stack, { yPercent: 0 });
            gsap.set(viewport, { clipPath: 'inset(0 0 0 0)' });
            gsap
                .timeline({
                    delay: staggerMs / 1000,
                    onComplete: () => {
                        stack.replaceChildren();
                        const settled = document.createElement('span');
                        settled.className = cn('countdown-reel-digit-line block', className);
                        settled.textContent = digit;
                        stack.append(settled);
                        gsap.set(stack, { yPercent: 0 });
                        shown.current = digit;
                    },
                })
                .to(stack, {
                    yPercent: -50,
                    duration: 0.42,
                    ease: 'power2.out',
                });
        }, viewport);

        return () => ctx.revert();
    }, [digit, className, reduceMotion, staggerMs]);

    return (
        <span
            ref={viewportRef}
            className="countdown-reel-slot relative inline-block overflow-hidden leading-none align-baseline"
            style={{ height: '1em' }}
        >
            <span ref={stackRef} className="countdown-reel-stack inline-flex flex-col will-change-transform">
                <span className={cn('countdown-reel-digit-line block', className)}>{shown.current}</span>
            </span>
        </span>
    );
}

/**
 * Live countdown value with per-digit reel ticks when a figure changes.
 * Mount shows the current value immediately (no spin-up from zero).
 */
export function CountdownDigitReel({
    value,
    pad = 2,
    className,
    digitClassName,
    style,
    stagger = 0,
}: CountdownDigitReelProps) {
    const reduceMotion =
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const safe = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    const width = Math.max(pad, String(safe).length);
    const text = String(safe).padStart(width, '0');
    const chars = text.split('');

    return (
        <span
            className={cn('countdown-reel inline-flex items-baseline justify-center tabular-nums', className)}
            style={style}
            aria-label={text}
        >
            {chars.map((char, index) => (
                <DigitSlot
                    // Re-key only when digit count grows/shrinks (e.g. 99 → 100).
                    key={`d-${width}-${index}`}
                    digit={char}
                    className={digitClassName}
                    reduceMotion={reduceMotion}
                    staggerMs={Math.max(0, stagger) * index * 18}
                />
            ))}
        </span>
    );
}
