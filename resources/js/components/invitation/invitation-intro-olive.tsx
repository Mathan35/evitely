import { useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

export const OLIVE_COVER_SRC = '/images/intros/olive/cover.jpg?v=olive-garden-v3b';
export const OLIVE_FABRIC_SRC = '/images/intros/olive/fabric.jpg';

/** Olive garden seal — panels peel → cream curtains → live event */
export const OLIVE_OPEN_MS = 2400;
/** Show the live event under the parting curtains */
export const OLIVE_REVEAL_MS = 380;

type Ripple = { id: number; x: number; y: number; kind: 'tap' | 'burst' };
type SealPointerLike = ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>;

/** Refined gold medallion — idle halo + tap/burst ripples. */
function OliveSealButton({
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

    function spawnRipple(event: SealPointerLike, kind: Ripple['kind']): void {
        const rect = event.currentTarget.getBoundingClientRect();
        const id = event.timeStamp + (kind === 'burst' ? 1 : 0);
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        setRipples((prev) => [...prev.slice(-5), { id, x, y, kind }]);
        window.setTimeout(
            () => {
                setRipples((prev) => prev.filter((ripple) => ripple.id !== id));
            },
            kind === 'burst' ? 1200 : 800,
        );
    }

    const className = cn(
        'invitation-intro-olive-seal absolute',
        compact && 'invitation-intro-olive-seal--compact',
        opening && 'invitation-intro-olive-seal--opening',
    );

    const body = (
        <>
            {!compact ? (
                <span className="invitation-intro-olive-seal-halo" aria-hidden>
                    <span className="invitation-intro-olive-seal-halo-ring invitation-intro-olive-seal-halo-ring--a" />
                    <span className="invitation-intro-olive-seal-halo-ring invitation-intro-olive-seal-halo-ring--b" />
                    <span className="invitation-intro-olive-seal-halo-ring invitation-intro-olive-seal-halo-ring--c" />
                </span>
            ) : null}

            <span className="invitation-intro-olive-seal-plate" aria-hidden>
                <span className="invitation-intro-olive-seal-outer" />
                <span className="invitation-intro-olive-seal-inner">
                    <span className="invitation-intro-olive-seal-leaf" />
                    <span className="invitation-intro-olive-seal-word">Invitation</span>
                    <span className="invitation-intro-olive-seal-cta">Tap to open</span>
                    <span className="invitation-intro-olive-seal-leaf invitation-intro-olive-seal-leaf--flip" />
                </span>
                <span className="invitation-intro-olive-seal-shine" />
            </span>

            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className={cn(
                              'invitation-intro-olive-seal-ripple',
                              ripple.kind === 'burst' && 'invitation-intro-olive-seal-ripple--burst',
                          )}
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
                    spawnRipple(event, 'tap');
                }
            }}
            onClick={(event) => {
                event.stopPropagation();
                if (!opening) {
                    spawnRipple(event, 'burst');
                    onOpen();
                }
            }}
        >
            {body}
        </button>
    );
}

export function InvitationIntroOliveFx({
    content: _content,
    opening,
    compact,
    onOpen,
}: {
    content: InvitationIntroContent;
    opening: boolean;
    compact?: boolean;
    onOpen: () => void;
}) {
    const hint = 'Tap to open';
    void _content;

    return (
        <div
            className={cn(
                'invitation-intro-olive absolute inset-0',
                opening && 'invitation-intro-olive--opening',
                compact && 'invitation-intro-olive--compact',
            )}
        >
            <div className="invitation-intro-olive-curtains" aria-hidden>
                <div className="invitation-intro-olive-curtain invitation-intro-olive-curtain--left">
                    <img src={OLIVE_FABRIC_SRC} alt="" className="invitation-intro-olive-curtain-img" draggable={false} />
                    <span className="invitation-intro-olive-curtain-pleat" />
                    <span className="invitation-intro-olive-curtain-trim" />
                    <span className="invitation-intro-olive-curtain-shade" />
                </div>
                <div className="invitation-intro-olive-curtain invitation-intro-olive-curtain--right">
                    <img src={OLIVE_FABRIC_SRC} alt="" className="invitation-intro-olive-curtain-img" draggable={false} />
                    <span className="invitation-intro-olive-curtain-pleat" />
                    <span className="invitation-intro-olive-curtain-trim" />
                    <span className="invitation-intro-olive-curtain-shade" />
                </div>
            </div>

            <div className="invitation-intro-olive-cover">
                <div className="invitation-intro-olive-panel invitation-intro-olive-panel--left">
                    <img
                        src={OLIVE_COVER_SRC}
                        alt=""
                        className="invitation-intro-olive-panel-img invitation-intro-olive-panel-img--left"
                        draggable={false}
                    />
                </div>
                <div className="invitation-intro-olive-panel invitation-intro-olive-panel--right">
                    <img
                        src={OLIVE_COVER_SRC}
                        alt=""
                        className="invitation-intro-olive-panel-img invitation-intro-olive-panel-img--right"
                        draggable={false}
                    />
                </div>

                <div className="invitation-intro-olive-veil" aria-hidden />
                <OliveSealButton opening={opening} onOpen={onOpen} compact={compact} hint={hint} />
            </div>
        </div>
    );
}
