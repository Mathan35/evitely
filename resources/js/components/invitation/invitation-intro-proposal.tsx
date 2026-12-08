import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';
import { useProposalIntroCanvas } from '@/lib/proposal-intro-canvas';
import { cn } from '@/lib/utils';

/** Proposal plays through the hero push-in, then the curtain dismisses. */
export const PROPOSAL_OPEN_MS = 6600;
/** Live site peeks as the accept beat settles (0.78 × open). */
export const PROPOSAL_REVEAL_MS = Math.round(6600 * 0.78);

const DEFAULT_OCCASION = 'Two Lives \u2022 One Promise';
const HINT = 'Open invitation';

function proposalCta(openCta?: string | null): string {
    const supplied = (openCta || '').trim();
    if (!supplied || supplied.toLowerCase() === 'open') {
        return 'Open Invitation';
    }
    return supplied;
}

export function InvitationIntroProposalFx({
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
    const { sceneCanvasRef, ringCanvasRef } = useProposalIntroCanvas(opening);
    const occasion = (content.ceremonyLine || '').trim() || DEFAULT_OCCASION;
    const hosts = (content.hostsLine || '').trim() || 'You are invited';
    const dateLabel = (content.dateLongLine || content.dateLine || '').trim();
    const placeLabel = (content.placeLine || '').trim();
    const meta = [dateLabel, placeLabel].filter(Boolean).join(' \u2022 ');
    const cta = proposalCta(content.openCta);
    const ariaLabel = (content.openHint || HINT).trim() || HINT;

    const ringFace = (
        <>
            <span className="invitation-intro-proposal-ring-orbit">
                <canvas
                    ref={ringCanvasRef}
                    width={136}
                    height={136}
                    className="invitation-intro-proposal-ring-canvas"
                    aria-hidden
                />
            </span>
            <span className="invitation-intro-proposal-ring-label">{cta}</span>
        </>
    );

    return (
        <div
            className={cn(
                'invitation-intro-proposal absolute inset-0',
                opening && 'sunrise-active',
                compact && 'invitation-intro-proposal--compact',
            )}
            role={compact ? undefined : 'dialog'}
            aria-modal={compact ? undefined : true}
            aria-label={compact ? undefined : 'Wedding Invitation Intro'}
        >
            <canvas ref={sceneCanvasRef} className="invitation-intro-proposal-canvas" aria-hidden />

            <div className="invitation-intro-proposal-card">
                <p className="invitation-intro-proposal-occasion">{occasion}</p>
                <h2 className="invitation-intro-proposal-hosts">{hosts}</h2>
                {meta ? <p className="invitation-intro-proposal-meta">{meta}</p> : null}
                {compact ? (
                    <span className="invitation-intro-proposal-ring" aria-hidden>
                        {ringFace}
                    </span>
                ) : (
                    <button
                        type="button"
                        className="invitation-intro-proposal-ring"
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
                        {ringFace}
                    </button>
                )}
            </div>
        </div>
    );
}
