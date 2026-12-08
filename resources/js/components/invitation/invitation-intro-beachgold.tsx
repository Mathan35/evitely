import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { useBeachSceneCanvas } from '@/lib/beach-intro-canvas';
import { cn } from '@/lib/utils';

/** Curtain dismiss matches the golden-hour HTML (waves surge, then the overlay leaves). */
export const BEACHGOLD_OPEN_MS = 950;
/** Live site peeks as the shoreline wash begins. */
export const BEACHGOLD_REVEAL_MS = 280;

const DEFAULT_OCCASION = 'Golden Hour \u2022 Coastal Celebration';
const HINT = 'Open invitation';

function beachMonogram(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    if (!compact) {
        return '\u00b7';
    }
    if (compact.includes('&')) {
        return compact.replace(/&/g, ' & ').replace(/\s+/g, ' ').trim();
    }
    if (compact.length === 2) {
        return `${compact[0]} & ${compact[1]}`;
    }
    return compact;
}

function beachCta(openCta?: string | null): string {
    const supplied = (openCta || '').trim();
    if (!supplied || supplied.toLowerCase() === 'open') {
        return 'Open Invitation';
    }
    return supplied;
}

export function InvitationIntroBeachgoldFx({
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
    const canvasRef = useBeachSceneCanvas('beachgold', opening);
    const monogram = beachMonogram(content.initials);
    const occasion = (content.ceremonyLine || '').trim() || DEFAULT_OCCASION;
    const hosts = (content.hostsLine || '').trim() || 'You are invited';
    const dateLabel = (content.dateLongLine || content.dateLine || '').trim();
    const placeLabel = (content.placeLine || '').trim();
    const meta = [dateLabel, placeLabel].filter(Boolean).join(' \u2022 ');
    const cta = beachCta(content.openCta);
    const ariaLabel = (content.openHint || HINT).trim() || HINT;

    const pill = <span>{cta}</span>;

    return (
        <div
            className={cn(
                'invitation-intro-beachgold absolute inset-0',
                opening && 'waves-surging',
                compact && 'invitation-intro-beach--compact',
            )}
            role={compact ? undefined : 'dialog'}
            aria-modal={compact ? undefined : true}
            aria-label={compact ? undefined : 'Golden Hour Beachfront Invitation'}
        >
            <canvas ref={canvasRef} className="invitation-intro-beach-canvas" aria-hidden />

            <div className="invitation-intro-beach-card">
                <p className="invitation-intro-beach-occasion">{occasion}</p>
                <div className="invitation-intro-beach-crest">
                    <span className="invitation-intro-beach-mono">{monogram}</span>
                </div>
                <h2 className="invitation-intro-beach-hosts">{hosts}</h2>
                {meta ? <p className="invitation-intro-beach-meta">{meta}</p> : null}
                {compact ? (
                    <span className="invitation-intro-beach-pill" aria-hidden>
                        {pill}
                    </span>
                ) : (
                    <button
                        type="button"
                        className="invitation-intro-beach-pill"
                        aria-label={`${cta}. ${ariaLabel}`}
                        data-ripple="off"
                        disabled={opening}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (!opening) {
                                onOpen();
                            }
                        }}
                    >
                        {pill}
                    </button>
                )}
            </div>
        </div>
    );
}
