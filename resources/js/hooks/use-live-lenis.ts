import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Weighted smooth scroll for live guest invite pages (document scroll).
 * Syncs Lenis ↔ ScrollTrigger; pauses under the invitation intro.
 * No-ops for reduced motion, editor frames, and SSR.
 */
export function useLiveLenis(enabled: boolean): void {
    useEffect(() => {
        if (!enabled || typeof window === 'undefined') {
            return;
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({
            // Slightly weighted — cinematic without feeling sluggish.
            duration: 1.1,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            touchMultiplier: 1.15,
            wheelMultiplier: 0.92,
            autoRaf: false,
        });

        lenis.on('scroll', ScrollTrigger.update);

        const tick = (time: number) => {
            lenis.raf(time * 1000);
        };
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        const stop = () => lenis.stop();
        const start = () => {
            lenis.start();
            ScrollTrigger.refresh();
        };

        if (document.querySelector('.invitation-intro')) {
            stop();
        }

        window.addEventListener('invite-intro-started', stop);
        window.addEventListener('invite-intro-opened', start);

        // After mount, refresh triggers so scrubbed sections see Lenis scroll.
        const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 120);

        document.documentElement.classList.add('lenis-live');

        return () => {
            window.clearTimeout(refresh);
            window.removeEventListener('invite-intro-started', stop);
            window.removeEventListener('invite-intro-opened', start);
            gsap.ticker.remove(tick);
            lenis.destroy();
            document.documentElement.classList.remove('lenis-live');
            ScrollTrigger.refresh();
        };
    }, [enabled]);
}
