import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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
        if (editor) {
            return;
        }

        const scroller = null;
        const ctx = gsap.context(() => {
            gsap.set(items, { opacity: 0, y: 14 });

            if (mode === 'immediate') {
                gsap.to(items, {
                    opacity: 1,
                    y: 0,
                    duration: 0.45,
                    stagger: 0.05,
                    ease: 'power2.out',
                });
                return;
            }

            ScrollTrigger.batch(items, {
                scroller: scroller ?? undefined,
                start: 'top 92%',
                once: true,
                batchMax: 8,
                interval: 0.1,
                onEnter: (batch) => {
                    gsap.to(batch, {
                        opacity: 1,
                        y: 0,
                        duration: 0.45,
                        stagger: 0.04,
                        ease: 'power2.out',
                        overwrite: true,
                    });
                },
            });
        }, root);

        const revealStuck = () => {
            items.forEach((item) => {
                const opacity = Number.parseFloat(window.getComputedStyle(item).opacity);
                if (opacity < 0.05 && item.getBoundingClientRect().top < window.innerHeight * 0.94) {
                    gsap.set(item, { opacity: 1, y: 0 });
                }
            });
        };
        const onOpened = () => {
            ScrollTrigger.refresh();
            window.setTimeout(revealStuck, 350);
        };
        window.addEventListener('invite-intro-opened', onOpened);
        const safety = window.setTimeout(revealStuck, 1100);

        return () => {
            window.removeEventListener('invite-intro-opened', onOpened);
            window.clearTimeout(safety);
            ctx.revert();
        };
    }, [rootRef, selector, enabled, mode]);
}
