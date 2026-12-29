import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';

/**
 * Cinematic Countdown Reveal Intro
 * 
 * Creates a dramatic intro where event details are hidden until
 * revealed through a smooth countdown/particle animation.
 * 
 * Features:
 * - Muted atmospheric background with subtle motion
 * - Countdown timer that reveals the event date
 * - Full reduced-motion support
 * - Mobile-responsive
 * - Accessible (semantic HTML, aria labels)
 */
export function CinematicIntro({
  eventDate = new Date('2027-06-15'),
  eventTitle = 'Celebration',
  eventLocation = '',
  introColor = '#8d6b3e', // Warm gold/amber theme
  introDuration = 3000, // ms
  showCountdown = true,
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [countdownDate, setCountdownDate] = useState<Date | null>(null);

  // Check for reduced-motion preference on mount
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // If user prefers reduced motion, show content immediately without animation
    setIsVisible(!prefersReducedMotion);
    setMounted(true);
  }, []);

  // Initialize countdown calculation
  useEffect(() => {
    if (!mounted) return;

    const updateCountdown = () => {
      const now = new Date();
      const diff = eventDate.getTime() - now.getTime();

      if (diff <= 0) {
        setCountdownDate(eventDate);
        setIsVisible(true);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      // Update the countdown display element
      const countEl = document.querySelector('[data-countdown]');
      if (countEl) {
        if (days > 0) {
          countEl.textContent = `${days}d ${hours}h ${minutes}m ${seconds}s`;
        } else if (hours > 0) {
          countEl.textContent = `${hours}h ${minutes}m ${seconds}s`;
        } else {
          countEl.textContent = `${minutes}m ${seconds}s remaining`;
        }
      }

      requestAnimationFrame(updateCountdown);
    };

    // Initial update
    updateCountdown();

    // Set up interval for continuous updates
    const intervalId = setInterval(updateCountdown, 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [mounted, eventDate]);

  // GSAP animation when visible
  useEffect(() => {
    if (!mounted || !isVisible || !ref.current) return;

    const timeline = gsap.timeline({
      defaults: { ease: 'power2.out' },
    });

    // 1. Fade in the container
    timeline.from(ref.current, {
      opacity: 0,
      y: 20,
      duration: introDuration / 4,
    })

    // 2. Reveal countdown
    .to('[data-countdown]', {
      opacity: 1,
      y: 0,
      duration: introDuration / 4,
    }, '-=0.3')

    // 3. Fade in title
    .to('h2.cinematic-title', {
      opacity: 1,
      y: 0,
      duration: introDuration / 4,
    }, '-=0.3')

    // 4. Show location
    .to('p.cinematic-location', {
      opacity: 1,
      y: 0,
      duration: introDuration / 4,
    }, '-=0.3');

  }, [mounted, isVisible, introDuration]);

  if (!mounted) {
    return null; // Loading...
  }

  // If reduced motion is preferred, just show content simply
  if (isVisible && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-black text-white px-4 sm:px-6 pt-12">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-[#8d6b3e] mb-4">
            {eventTitle}
          </h2>
          {eventLocation && (
            <p className="text-zinc-400 text-base mb-6">
              {eventLocation}
            </p>
          )}
          {showCountdown && countdownDate && (
            <p className="text-zinc-300 text-sm">
              {countdownDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          )}
          <p className="text-sm text-zinc-500">
            Scroll down to explore ∨
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className="relative min-h-screen overflow-hidden bg-black text-white"
      style={{
        // Subtle radial gradient background
        background: `radial-gradient(ellipse 80% 50% at 50% -20%, ${introColor}30, transparent 50%)`,
        '@media (prefers-reduced-motion: reduce)': {
          transition: 'none',
        },
      }}
    >
      {/* Subtle atmospheric gradient overlay */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #0a0a0f 0%, #1a1a2e 100%)',
          position: 'relative',
        }}
      >
        {/* Subtle moving particle pattern - very lightweight */}
        <div
          className="absolute top-0 left-0 right-0 bottom-0"
          style={{
            backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D512%20height%3D512%20viewBox%3D0%200%20512%20512%20%22%22%20xmlns%3Dhttp%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Ccircle%20cx%3D256%20cy%3D256%20r%3D8%20fill%3D%238d6b3e%22%20opacity%3D0.3%20number%3D40%20/%3E%3C%2Fsvg%22)"/>',
            backgroundSize: '200% 200%',
            animation: 'particleShift 25s linear infinite',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1,
          }}
        />
        <style>{`
          @keyframes particleShift {
            0% { background-position: 0 0; }
            100% { background-position: 200% 200%; }
          }
        `}</style>
      </div>

      {/* Revealable content */}
      <div className="relative z-10 min-h-full flex flex-col items-center justify-center pt-8 px-4 sm:pt-12">
        <div className="opacity-0 transition-opacity duration-3000">
          {/* Countdown display - revealed after animation */}
          {showCountdown && countdownDate && (
            <div
              className="countdown-wrapper relative inline-block mr-4"
              data-countdown
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatCountdown(countdownDate)}
            </div>
          )}

          {/* Title - fades in after animation */}
          <h2
            className="cinematic-title text-4xl lg:text-5xl font-extrabold tracking-tighter mb-4"
          >
            {eventTitle}
          </h2>

          {/* Location if provided */}
          {eventLocation && (
            <p
              className="cinematic-location text-zinc-400 text-base mb-8"
            >
              {eventLocation}
            </p>
          )}

          {/* CTA button - visible after reveal is complete */}
          {isVisible && (
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href="/designs/wedding"
                className="inline-flex items-center justify-center rounded-full bg-[#8d6b3e] px-6 py-3 text-lg font-medium text-white hover:bg-[#a8804e] transition-colors"
                aria-label="View wedding designs"
              >
                Browse Designs
                <svg
                  className="ml-2 h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Scroll prompt - only after intro completes */}
      {isVisible && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && (
        <div
          className="absolute bottom-6 left-1/2 -translate-x-1/2 text-zinc-500 text-xs"
          aria-label="Scroll down to explore"
        >
          Scroll down to explore ∨
        </div>
      )}
    </div>
  );
}

/**
 * Format countdown date into readable format
 */
function formatCountdown(date: Date): string {
  const now = new Date();
  const diff = date.getTime() - now.getTime();

  if (diff <= 0) {
    return 'Today!';
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}