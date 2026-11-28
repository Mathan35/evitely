import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

export const GARNET_TEXTURE_SRC = '/images/intros/garnet/texture.jpg';
export const GARNET_ROSES_SRC = '/images/intros/garnet/roses.jpg';
export const GARNET_SEAL_SRC = '/images/intros/garnet/seal.jpg';

/** VID_20261127_204429_7 — burgundy petal flaps + wax seal → live event page */
export const GARNET_OPEN_MS = 2600;
/** Show the live event under the parting flaps */
export const GARNET_REVEAL_MS = 420;

type Ripple = { id: number; x: number; y: number };

function GarnetSealButton({
    initials,
    opening,
    onOpen,
    compact,
    hint,
}: {
    initials: string;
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
        'invitation-intro-garnet-seal absolute',
        compact && 'invitation-intro-garnet-seal--compact',
        opening && 'invitation-intro-garnet-seal--opening',
    );

    const body = (
        <>
            <img src={GARNET_SEAL_SRC} alt="" className="invitation-intro-garnet-seal-img" draggable={false} />
            <span className="invitation-intro-garnet-seal-mono">{initials}</span>
            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className="invitation-intro-garnet-seal-ripple"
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

export function InvitationIntroGarnetFx({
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
    const hosts = (content.hostsLine || '').trim();
    const parts = hosts
        .split(/\s*&\s*|\s+and\s+/i)
        .map((part) => part.trim())
        .filter(Boolean);
    const first = (value: string) => value.split(/\s+/)[0] || value;
    const a = parts[0] ? first(parts[0]) : '·';
    const b = parts[1] ? first(parts[1]) : parts[0] && parts[0].split(/\s+/).length > 1 ? parts[0].split(/\s+/)[1] : '·';
    const initials = (content.initials || `${a[0] || '·'}&${b[0] || '·'}`).replace(/\s+/g, '');
    const hint = 'Tap the seal to open';

    return (
        <div
            className={cn(
                'invitation-intro-garnet absolute inset-0',
                opening && 'invitation-intro-garnet--opening',
            )}
        >
            {/* Live event page shows through once onReveal fires — no intermediate arch card */}

            <div className="invitation-intro-garnet-flaps" aria-hidden>
                <div className="invitation-intro-garnet-flap invitation-intro-garnet-flap--top">
                    <span
                        className="invitation-intro-garnet-flap-face"
                        style={{ backgroundImage: `url(${GARNET_TEXTURE_SRC})` }}
                    />
                    <span className="invitation-intro-garnet-flap-edge" />
                </div>
                <div className="invitation-intro-garnet-flap invitation-intro-garnet-flap--bottom">
                    <span
                        className="invitation-intro-garnet-flap-face"
                        style={{ backgroundImage: `url(${GARNET_TEXTURE_SRC})` }}
                    />
                    <span className="invitation-intro-garnet-flap-edge" />
                </div>
                <div className="invitation-intro-garnet-flap invitation-intro-garnet-flap--left">
                    <span
                        className="invitation-intro-garnet-flap-face"
                        style={{ backgroundImage: `url(${GARNET_TEXTURE_SRC})` }}
                    />
                    <span
                        className="invitation-intro-garnet-flap-roses"
                        style={{ backgroundImage: `url(${GARNET_ROSES_SRC})` }}
                    />
                    <span className="invitation-intro-garnet-flap-edge" />
                </div>
                <div className="invitation-intro-garnet-flap invitation-intro-garnet-flap--right">
                    <span
                        className="invitation-intro-garnet-flap-face"
                        style={{ backgroundImage: `url(${GARNET_TEXTURE_SRC})` }}
                    />
                    <span
                        className="invitation-intro-garnet-flap-roses invitation-intro-garnet-flap-roses--mirror"
                        style={{ backgroundImage: `url(${GARNET_ROSES_SRC})` }}
                    />
                    <span className="invitation-intro-garnet-flap-edge" />
                </div>
                <span className="invitation-intro-garnet-xglow" />
            </div>

            <GarnetSealButton
                initials={initials}
                opening={opening}
                onOpen={onOpen}
                compact={compact}
                hint={hint}
            />
            {!compact ? <p className="invitation-intro-garnet-hint">Tap the seal to open</p> : null}
        </div>
    );
}
