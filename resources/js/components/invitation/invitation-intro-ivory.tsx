import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

export const IVORY_PAPER_SRC = '/images/intros/ivory/paper.jpg';

/** VID_20261127_204429_9.mp4 ≈ 2.97s */
export const IVORY_OPEN_MS = 2970;
/** Live event page appears as the V-flap lifts */
export const IVORY_REVEAL_MS = 420;

type Ripple = { id: number; x: number; y: number };

export function ivoryHostNames(hostsLine?: string | null): [string, string] {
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

export function ivoryInitials(hostsLine?: string | null): string {
    const [a, b] = ivoryHostNames(hostsLine);
    return `${(a[0] || 'A').toUpperCase()}${(b[0] || 'K').toUpperCase()}`;
}

function formatIvoryDate(content: InvitationIntroContent): string {
    const raw = content.dateLongLine || content.dateLine || '';
    if (!raw) {
        return '';
    }
    // Prefer compact "14 FEB 2027" style when possible
    const match = raw.match(/(\d{1,2})\s+([A-Za-z]{3,9})\.?\s+(\d{4})/);
    if (match) {
        return `${match[1]} ${match[2].slice(0, 3).toUpperCase()} ${match[3]}`;
    }
    return raw.toUpperCase();
}

function IvorySealButton({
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
        'invitation-intro-ivory-seal absolute',
        compact && 'invitation-intro-ivory-seal--compact',
        opening && 'invitation-intro-ivory-seal--opening',
    );

    const body = (
        <>
            <span className="invitation-intro-ivory-seal-rim" aria-hidden />
            <span className="invitation-intro-ivory-seal-face" aria-hidden />
            <span className="invitation-intro-ivory-seal-leaf" aria-hidden>
                <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
                    <g fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
                        {/* Twin olive / laurel sprigs — embossed leaf motif */}
                        <path d="M32 12c1.5 8 6 15 14 20-7 3-12 9-14 20" />
                        <path d="M32 12c-1.5 8-6 15-14 20 7 3 12 9 14 20" />
                        <path d="M32 18v26" />
                        <path d="M26 22c-3.5 1.5-6 4-7.5 7" />
                        <path d="M38 22c3.5 1.5 6 4 7.5 7" />
                        <path d="M25 32c-3 2-5 4.5-6 7.5" />
                        <path d="M39 32c3 2 5 4.5 6 7.5" />
                        <path d="M27 42c-2 2-3.5 4-4 6" />
                        <path d="M37 42c2 2 3.5 4 4 6" />
                        <path d="M22 28c-1.5-3.5 0.5-6.5 3-7.5" />
                        <path d="M42 28c1.5-3.5-0.5-6.5-3-7.5" />
                    </g>
                </svg>
            </span>
            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className="invitation-intro-ivory-seal-ripple"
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

function IvoryBotanical() {
    return (
        <svg className="invitation-intro-ivory-botanical" viewBox="0 0 120 36" aria-hidden>
            <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 22c18-14 36-14 52-2 16 12 34 12 52 0" />
                <path d="M28 18c-2-6 2-10 6-10" />
                <path d="M44 14c0-6 5-9 9-8" />
                <path d="M60 20c1-7 6-10 10-9" />
                <path d="M76 16c2-6 7-8 11-6" />
                <path d="M92 18c3-5 8-7 12-5" />
                <path d="M36 24c-3 4-1 8 2 9" />
                <path d="M52 26c-1 5 2 8 6 8" />
                <path d="M68 24c1 5 5 7 9 6" />
                <path d="M84 26c2 4 6 6 10 4" />
            </g>
        </svg>
    );
}

export function InvitationIntroIvoryFx({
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
    const [nameA, nameB] = ivoryHostNames(content.hostsLine);
    const initials = ivoryInitials(content.hostsLine);
    const dateLabel = formatIvoryDate(content);
    const hint = content.openHint || 'Tap the seal to open';

    return (
        <div
            className={cn(
                'invitation-intro-ivory absolute inset-0',
                opening && 'invitation-intro-ivory--opening',
                compact && 'invitation-intro-ivory--compact',
            )}
            onClick={!compact && !opening ? onOpen : undefined}
            role={compact ? undefined : 'presentation'}
        >
            {/* Lower pocket — invite line + botanical (cream sheet under the V) */}
            <div
                className="invitation-intro-ivory-pocket"
                style={{ backgroundImage: `url(${IVORY_PAPER_SRC})` }}
            >
                <span className="invitation-intro-ivory-pocket-wash" aria-hidden />
                <div className="invitation-intro-ivory-pocket-copy">
                    <p className="invitation-intro-ivory-invite">Invite you to celebrate</p>
                    <p className="invitation-intro-ivory-invite-sub">our wedding day</p>
                    <IvoryBotanical />
                </div>
            </div>

            {/* V-flap — hinges from the top; lifts to reveal the live event page */}
            <div className="invitation-intro-ivory-flap-stage">
                <div
                    className="invitation-intro-ivory-flap"
                    style={{ backgroundImage: `url(${IVORY_PAPER_SRC})` }}
                >
                    <span className="invitation-intro-ivory-flap-edge" aria-hidden />
                    <span className="invitation-intro-ivory-flap-shade" aria-hidden />
                    <div className="invitation-intro-ivory-flap-copy">
                        <p className="invitation-intro-ivory-mono" aria-hidden={compact || undefined}>
                            {initials}
                        </p>
                        {dateLabel ? (
                            <p className="invitation-intro-ivory-date">
                                <span aria-hidden>—</span> {dateLabel} <span aria-hidden>—</span>
                            </p>
                        ) : null}
                        <div className="invitation-intro-ivory-hosts">
                            <span className="invitation-intro-ivory-host">{nameA}</span>
                            <span className="invitation-intro-ivory-and">and</span>
                            <span className="invitation-intro-ivory-host">{nameB}</span>
                        </div>
                    </div>
                </div>

                <IvorySealButton opening={opening} onOpen={onOpen} compact={compact} hint={hint} />
            </div>
        </div>
    );
}
