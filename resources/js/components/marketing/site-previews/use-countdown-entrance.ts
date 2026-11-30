import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';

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

/** Entrance for every countdown layout: figures slide in, digits pop, then a slow float. */
export function useCountdownEntrance(rootRef: RefObject<HTMLElement | null>, replayKey: string): void {
    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        if (!root.classList.contains('occasion-countdown-root') && root.querySelector('.occasion-countdown-root')) {
            return;
        }

        const cartoons = Array.from(root.querySelectorAll<HTMLElement>('.countdown-cartoon'));
        const mid = root.getBoundingClientRect().left + root.getBoundingClientRect().width / 2;
        const leftFigures = cartoons.filter((node) => node.getBoundingClientRect().left < mid);
        const rightFigures = cartoons.filter((node) => node.getBoundingClientRect().left >= mid);
        const digits = root.querySelectorAll<HTMLElement>('.countdown-digits > div, .countdown-pod');
        const heading = root.querySelectorAll<HTMLElement>(':scope > p');

        let played = false;
        const ctx = gsap.context(() => {
            if (cartoons.length > 0) {
                gsap.set(cartoons, { animation: 'none' });
            }
            if (leftFigures.length > 0) {
                gsap.set(leftFigures, { x: -42, opacity: 0 });
            }
            if (rightFigures.length > 0) {
                gsap.set(rightFigures, { x: 42, opacity: 0 });
            }
            if (digits.length > 0) {
                gsap.set(digits, { scale: 0.7, opacity: 0, y: 18 });
            }
            if (heading.length > 0) {
                gsap.set(heading, { y: 18, opacity: 0 });
            }

            const intro = gsap.timeline({ paused: true });
            if (heading.length > 0) {
                intro.to(heading, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power2.out' }, 0);
            }
            if (leftFigures.length > 0) {
                intro.to(leftFigures, { x: 0, opacity: 1, duration: 0.85, ease: 'power3.out' }, 0.08);
            }
            if (rightFigures.length > 0) {
                intro.to(rightFigures, { x: 0, opacity: 1, duration: 0.85, ease: 'power3.out' }, 0.08);
            }
            if (digits.length > 0) {
                intro.to(
                    digits,
                    { scale: 1, opacity: 1, y: 0, duration: 0.55, stagger: 0.09, ease: 'back.out(2)' },
                    0.18,
                );
            }
            if (cartoons.length > 0) {
                intro.add(() => {
                    gsap.to(cartoons, {
                        y: -6,
                        duration: 3,
                        ease: 'sine.inOut',
                        yoyo: true,
                        repeat: -1,
                    });
                });
            }

            const play = () => {
                if (played) {
                    return;
                }
                played = true;
                intro.play();
            };

            const scroller = scrollParent(root);
            const observer = new IntersectionObserver(
                (entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) {
                        play();
                    }
                },
                { root: scroller, threshold: 0.15 },
            );
            observer.observe(root);
            const safety = window.setTimeout(play, 700);

            return () => {
                observer.disconnect();
                window.clearTimeout(safety);
            };
        }, root);

        return () => ctx.revert();
    }, [rootRef, replayKey]);
}
