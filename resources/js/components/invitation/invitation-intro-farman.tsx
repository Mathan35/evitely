import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

/** VID_20261127_204429_5.mp4 ≈ 4.07s */
export const FARMAN_OPEN_MS = 4050;
/** Show live event page under the unroll as the cover clears */
export const FARMAN_REVEAL_MS = 900;

type Ripple = { id: number; x: number; y: number };

/** First names — matches the video cover stack. */
export function farmanHostNames(hostsLine?: string | null): [string, string] {
    const parts = (hostsLine || '')
        .split(/\s*&\s*|\s+and\s+/i)
        .map((part) => part.trim())
        .filter(Boolean);
    const first = (value: string) => value.split(/\s+/)[0] || value;
    if (parts.length >= 2) {
        return [first(parts[0]), first(parts[1])];
    }
    if (parts[0]) {
        const words = parts[0].split(/\s+/).filter(Boolean);
        if (words.length >= 2) {
            return [words[0], words[1]];
        }
        return [parts[0], 'You'];
    }
    return ['Together', 'Forever'];
}

function FarmanSealButton({
    opening,
    onOpen,
    compact,
    hint,
}: {
    opening: boolean;
    onOpen: () => void;
    compact?: boolean;
    hint: string;
}) {
    const [ripples, setRipples] = useState<Ripple[]>([]);

    function spawnRipple(event: ReactPointerEvent<HTMLElement>): void {
        const rect = event.currentTarget.getBoundingClientRect();
        const id = event.timeStamp;
        setRipples((prev) => [...prev.slice(-2), { id, x: event.clientX - rect.left, y: event.clientY - rect.top }]);
        window.setTimeout(() => {
            setRipples((prev) => prev.filter((ripple) => ripple.id !== id));
        }, 700);
    }

    const className = cn(
        'invitation-intro-farman-seal absolute',
        compact && 'invitation-intro-farman-seal--compact',
        opening && 'invitation-intro-farman-seal--opening',
    );

    const body = (
        <>
            <span className="invitation-intro-farman-seal-disc" aria-hidden />
            <span className="invitation-intro-farman-seal-ring" aria-hidden />
            <span className="invitation-intro-farman-seal-gem" aria-hidden />
            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className="invitation-intro-farman-seal-ripple"
                          style={{ left: ripple.x, top: ripple.y }}
                          aria-hidden
                      />
                  ))
                : null}
        </>
    );

    if (compact) {
        return (
            <span className={className} aria-hidden>
                {body}
            </span>
        );
    }

    return (
        <button
            type="button"
            className={className}
            aria-label={hint}
            data-ripple="off"
            disabled={opening}
            onPointerDown={(event) => {
                if (!opening) {
                    spawnRipple(event);
                }
            }}
            onClick={(event) => {
                event.stopPropagation();
                if (!opening) {
                    onOpen();
                }
            }}
        >
            {body}
        </button>
    );
}

function FarmanRod({ side }: { side: 'top' | 'bottom' }) {
    return (
        <div className={`invitation-intro-farman-rod invitation-intro-farman-rod--${side}`} aria-hidden>
            <span className="invitation-intro-farman-rod-shaft" />
            <span className="invitation-intro-farman-rod-cap invitation-intro-farman-rod-cap--left" />
            <span className="invitation-intro-farman-rod-cap invitation-intro-farman-rod-cap--right" />
        </div>
    );
}

export function InvitationIntroFarmanFx({
    content,
    opening,
    compact,
    onOpen,
}: {
    content: InvitationIntroContent;
    opening: boolean;
    compact?: boolean;
    onOpen: () => void;
}) {
    const [nameA, nameB] = farmanHostNames(content.hostsLine);
    const dateLabel = content.dateLongLine || content.dateLine || '';
    const hint = content.openHint || 'Tap anywhere to unroll';

    return (
        <div
            className={cn(
                'invitation-intro-farman absolute inset-0',
                opening && 'invitation-intro-farman--opening',
                compact && 'invitation-intro-farman--compact',
            )}
            onClick={!compact && !opening ? onOpen : undefined}
            role={compact ? undefined : 'presentation'}
        >
            {/* Maroon cover — clears so the live event page shows under the unroll */}
            <div className="invitation-intro-farman-cover">
                <span className="invitation-intro-farman-cover-glow" aria-hidden />
                <span className="invitation-intro-farman-cover-grain" aria-hidden />
                <div className="invitation-intro-farman-cover-copy">
                    <p className="invitation-intro-farman-blessing">॥ श्री गणेशाय नमः ॥</p>
                    <p className="invitation-intro-farman-kicker">Wedding invitation</p>
                    <div className="invitation-intro-farman-hosts">
                        <span className="invitation-intro-farman-host">{nameA}</span>
                        <span className="invitation-intro-farman-amp" aria-hidden>
                            &
                        </span>
                        <span className="invitation-intro-farman-host">{nameB}</span>
                    </div>
                </div>
                {dateLabel ? <p className="invitation-intro-farman-date">{dateLabel}</p> : null}
                {!compact ? <p className="invitation-intro-farman-hint">Tap anywhere to unroll</p> : null}
            </div>

            {/*
              Scroll stage: rods travel; parchment is a clear window (not a screenshot)
              so the live event page underneath is what guests see as it unrolls.
            */}
            <div className="invitation-intro-farman-stage">
                <div className="invitation-intro-farman-parchment" aria-hidden>
                    <span className="invitation-intro-farman-parchment-edge" />
                </div>

                <FarmanRod side="top" />
                <FarmanRod side="bottom" />

                <div className="invitation-intro-farman-tube" aria-hidden>
                    <span className="invitation-intro-farman-tube-body" />
                    <span className="invitation-intro-farman-tube-cap invitation-intro-farman-tube-cap--left" />
                    <span className="invitation-intro-farman-tube-cap invitation-intro-farman-tube-cap--right" />
                    <span className="invitation-intro-farman-cord invitation-intro-farman-cord--left" />
                    <span className="invitation-intro-farman-cord invitation-intro-farman-cord--right" />
                    <span className="invitation-intro-farman-tassel" />
                </div>

                <FarmanSealButton opening={opening} onOpen={onOpen} compact={compact} hint={hint} />
            </div>
        </div>
    );
}
