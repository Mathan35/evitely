import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { cn } from '@/lib/utils';

export const SAREE_COVER_SRC = '/images/intros/saree/cover.jpg';
export const SAREE_REVEAL_SRC = '/images/intros/saree/reveal.jpg';
export const SAREE_SEAL_SRC = '/images/intros/saree/seal.jpg';
export const TEMPLE_REVEAL_FALLBACK_SRC = '/images/intros/temple/reveal.jpg';
/** Match ~2.1s open in VID_20261127_204429_4 */
export const SAREE_OPEN_MS = 2100;
export const SAREE_REVEAL_MS = 480;

type Ripple = { id: number; x: number; y: number };

function revealImageFor(art?: InvitationIntroContent['revealArt']): string {
    if (art === 'saree') {
        return SAREE_REVEAL_SRC;
    }
    if (art === 'temple') {
        return TEMPLE_REVEAL_FALLBACK_SRC;
    }
    // Neutral parchment / temple card — no person portrait
    return SAREE_COVER_SRC;
}

function displayName(hostsLine?: string | null): string {
    const raw = (hostsLine || '').trim();
    if (!raw) {
        return 'YOU ARE INVITED';
    }
    return raw.toUpperCase();
}

function titleLines(content: InvitationIntroContent): [string, string] {
    const title = (content.coverTitle || '').trim();
    const subtitle = (content.coverSubtitle || '').trim();
    if (title && subtitle) {
        return [title, subtitle];
    }
    const ceremony = (content.ceremonyLine || 'CELEBRATION').trim();
    const parts = ceremony.split(/\s+/);
    if (parts.length >= 2) {
        return [parts[0], parts.slice(1).join(' ')];
    }
    return [ceremony || 'You Are', 'Invited'];
}

function blurbLines(blurb?: string | null): string[] {
    const raw = (blurb || '').trim();
    if (!raw) {
        return ['A special gathering', 'with the people who matter.'];
    }
    return raw.split(/\n+/).map((line) => line.trim()).filter(Boolean);
}

export function SareeSealButton({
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
        'invitation-intro-saree-seal absolute',
        compact && 'invitation-intro-saree-seal--compact',
        opening && 'invitation-intro-saree-seal--opening',
    );

    const body = (
        <>
            <img src={SAREE_SEAL_SRC} alt="" className="invitation-intro-saree-seal-img" draggable={false} />
            <span className="invitation-intro-saree-tassel invitation-intro-saree-tassel--left" aria-hidden />
            <span className="invitation-intro-saree-tassel invitation-intro-saree-tassel--right" aria-hidden />
            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className="invitation-intro-saree-seal-ripple"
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

export function InvitationIntroSareeFx({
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
    const dateLabel = content.dateLongLine || content.dateLine || '';
    const timeLabel = content.timeLine || '';
    const [coverTitle, coverSubtitle] = titleLines(content);
    const name = displayName(content.hostsLine);
    const blurb = blurbLines(content.revealBlurb);
    const revealSrc = revealImageFor(content.revealArt);
    const showPersonPetals = content.revealArt === 'saree';

    return (
        <div
            className={cn(
                'invitation-intro-saree absolute inset-0',
                opening && 'invitation-intro-saree--opening',
                content.revealArt === 'cover' && 'invitation-intro-saree--art-cover',
                content.revealArt === 'temple' && 'invitation-intro-saree--art-temple',
            )}
        >
            <div className="invitation-intro-saree-reveal">
                <img src={revealSrc} alt="" className="invitation-intro-saree-reveal-img" draggable={false} />
                <span className="invitation-intro-saree-reveal-glow" aria-hidden />
                {showPersonPetals ? (
                    <div className="invitation-intro-saree-petals" aria-hidden>
                        {Array.from({ length: 12 }, (_, i) => (
                            <span
                                key={i}
                                className={`invitation-intro-saree-petal invitation-intro-saree-petal--${i}`}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="invitation-intro-saree-dust" aria-hidden>
                        {Array.from({ length: 8 }, (_, i) => (
                            <span
                                key={i}
                                className={`invitation-intro-saree-mote invitation-intro-saree-mote--${i}`}
                            />
                        ))}
                    </div>
                )}
                <div
                    className={cn(
                        'invitation-intro-saree-reveal-copy',
                        opening && 'invitation-intro-saree-reveal-copy--visible',
                    )}
                >
                    <p className="invitation-intro-saree-reveal-kicker">
                        {content.revealKicker || 'Join us for'}
                    </p>
                    <p className="invitation-intro-saree-reveal-title">{coverTitle}</p>
                    <p className="invitation-intro-saree-reveal-script">{coverSubtitle}</p>
                    <p className="invitation-intro-saree-reveal-as">
                        {content.revealAs || 'Celebrating'}
                    </p>
                    <p className="invitation-intro-saree-reveal-name">{name}</p>
                    <span className="invitation-intro-saree-reveal-rule" aria-hidden />
                    <p className="invitation-intro-saree-reveal-blurb">
                        {blurb.map((line) => (
                            <span key={line}>
                                {line}
                                <br />
                            </span>
                        ))}
                    </p>
                    {dateLabel ? (
                        <p className="invitation-intro-saree-reveal-meta">
                            <span
                                className="invitation-intro-saree-meta-icon invitation-intro-saree-meta-icon--date"
                                aria-hidden
                            />
                            {dateLabel}
                        </p>
                    ) : null}
                    {timeLabel ? (
                        <p className="invitation-intro-saree-reveal-meta">
                            <span
                                className="invitation-intro-saree-meta-icon invitation-intro-saree-meta-icon--time"
                                aria-hidden
                            />
                            {timeLabel}
                        </p>
                    ) : null}
                </div>
            </div>

            <div className="invitation-intro-saree-cover">
                <img src={SAREE_COVER_SRC} alt="" className="invitation-intro-saree-cover-img" draggable={false} />
                <div className="invitation-intro-saree-cover-copy">
                    {dateLabel ? <p className="invitation-intro-saree-cover-date">{dateLabel}</p> : null}
                    <span className="invitation-intro-saree-lotus" aria-hidden />
                    <h2 className="invitation-intro-saree-cover-title">
                        {coverTitle}
                        <span>{coverSubtitle}</span>
                    </h2>
                    {content.hostsLine ? (
                        <p className="invitation-intro-saree-cover-hosts">{content.hostsLine}</p>
                    ) : null}
                    <span className="invitation-intro-saree-lotus" aria-hidden />
                </div>
                <SareeSealButton
                    opening={opening}
                    onOpen={onOpen}
                    compact={compact}
                    hint={content.openHint || 'Tap to open'}
                />
                {!compact ? <p className="invitation-intro-saree-hint">Tap to open</p> : null}
            </div>
        </div>
    );
}
