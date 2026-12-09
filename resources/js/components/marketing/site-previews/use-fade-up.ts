import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';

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

        const items = Array.from(root.querySelectorAll<HTMLElement>(selector));
        if (items.length === 0) {
            return;
        }

        const editor = Boolean(root.closest('[data-editor-preview], .editor-live-preview'));
        if (editor) {
            return;
        }

        let played = false;
        let observer: IntersectionObserver | null = null;

        const ctx = gsap.context(() => {
            gsap.set(items, { opacity: 0, y: 10, force3D: true });

            if (mode === 'immediate') {
                played = true;
                gsap.to(items, {
                    opacity: 1,
                    y: 0,
                    duration: 0.28,
                    stagger: 0.025,
                    ease: 'power2.out',
                    overwrite: true,
                    force3D: true,
                });
            }
        }, root);

        if (mode === 'immediate') {
            return () => ctx.revert();
        }

        const play = () => {
            if (played) {
                return;
            }
            played = true;
            observer?.disconnect();

            ctx.add(() => {
                gsap.to(items, {
                    opacity: 1,
                    y: 0,
                    duration: 0.28,
                    stagger: 0.025,
                    ease: 'power2.out',
                    overwrite: true,
                    force3D: true,
                });
            });
        };

        // Pre-trigger well before the section enters the viewport so Lenis lag
        // never makes "Who is coming" / wishes / gifts animate late.
        observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    play();
                }
            },
            {
                rootMargin: '35% 0px 35% 0px',
                threshold: 0,
            },
        );
        observer.observe(root);

        const onOpened = () => {
            window.requestAnimationFrame(() => {
                if (root.getBoundingClientRect().top < window.innerHeight * 1.35) {
                    play();
                }
            });
        };
        window.addEventListener('invite-intro-opened', onOpened);

        return () => {
            window.removeEventListener('invite-intro-opened', onOpened);
            observer?.disconnect();
            ctx.revert();
        };
    }, [rootRef, selector, enabled, mode]);
}
