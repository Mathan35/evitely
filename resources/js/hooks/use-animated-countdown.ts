import type { CountdownState } from '@/hooks/use-countdown';

/**
 * Pass-through — visual entrance/tick motion lives in CountdownDigitReel.
 * Kept so call sites stay stable; always returns live values (never zeros).
 */
export function useAnimatedCountdown(countdown: CountdownState): CountdownState {
    return countdown;
}
