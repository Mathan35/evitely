import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function scrollParent(node: HTMLElement): HTMLElement | null {
    let el: HTMLElement | null = node.parentElement;
    while (el) {
        const style = window.getComputedStyle(el);
        if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 8) {
            return el;
        }
        el = el.parentElement;
    }
    return null;
}

export function useFadeUp(
    rootRef: RefObject<HTMLElement | null>,
    selector: string,
    enabled = true,
    mode: 'scroll' | 'immediate' = 'scroll',
): void {
    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root || !enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        gsap.registerPlugin(ScrollTrigger);
        const items = root.querySelectorAll<HTMLElement>(selector);
        if (items.length === 0) {
            return;
        }

        const editor = Boolean(root.closest('[data-editor-preview], .editor-live-preview'));
        const scroller = editor ? scrollParent(root) : null;
        const ctx = gsap.context(() => {
            if (mode === 'immediate') {
                gsap.fromTo(
                    items,
                    { opacity: 0, y: 18 },
                    { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power2.out' },
                );
                return;
            }
            ScrollTrigger.batch(items, {
                scroller: scroller ?? undefined,
                start: 'top 90%',
                once: true,
                onEnter: (batch) => {
                    gsap.fromTo(
                        batch,
                        { opacity: 0, y: 18 },
                        {
                            opacity: 1,
                            y: 0,
                            duration: 0.7,
                            stagger: 0.08,
                            ease: 'power2.out',
                            overwrite: true,
                        },
                    );
                },
            });
        }, root);

        return () => ctx.revert();
    }, [rootRef, selector, enabled, mode]);
}
