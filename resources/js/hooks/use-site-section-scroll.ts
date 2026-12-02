import { useCallback, useEffect, useRef, type RefObject } from 'react';

type Options = {
    /** Section id prefix — e.g. `gh-`, `hw-`, `cu-`. */
    prefix: string;
    /** Live View site uses document scroll (`framed=false`). */
    framed?: boolean;
    onBeforeScroll?: () => void;
};

/**
 * Live site section navigation.
 * Smooth-scrolls between sections. No festive home-return loader — the live
 * invite already opens with InvitationIntro as the first impression.
 */
export function useSiteSectionScroll(
    rootRef: RefObject<HTMLElement | null>,
    { prefix, framed = true, onBeforeScroll }: Options,
): {
    scrollTo: (id: string) => void;
    showHomeSkeleton: boolean;
} {
    const timersRef = useRef<number[]>([]);

    const clearTimers = useCallback(() => {
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
    }, []);

    useEffect(() => () => clearTimers(), [clearTimers]);

    const scrollTo = useCallback(
        (id: string) => {
            onBeforeScroll?.();
            clearTimers();

            const root = rootRef.current;
            const target = root?.querySelector<HTMLElement>(`#${prefix}${id}`);
            if (!target) {
                return;
            }

            // Live: jump home instantly when deep in the page; otherwise smooth-scroll.
            const live = !framed;
            const awayFromHome =
                live &&
                id === 'home' &&
                (typeof window !== 'undefined'
                    ? window.scrollY > Math.max(160, window.innerHeight * 0.45)
                    : false);

            if (awayFromHome) {
                target.scrollIntoView({ behavior: 'auto', block: 'start' });
                window.scrollTo({ top: 0, behavior: 'auto' });
                return;
            }

            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
        [clearTimers, framed, onBeforeScroll, prefix, rootRef],
    );

    return { scrollTo, showHomeSkeleton: false };
}
