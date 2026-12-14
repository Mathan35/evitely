import {
    useEffect,
    useMemo,
    useState,
    type CSSProperties,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
} from 'react';
import { introCopyFor } from '@/lib/invitation-intro-copy';
import {
    DEFAULT_INTRO_STYLE,
    resolveIntroStyleId,
    type IntroStyleId,
} from '@/lib/invitation-intro-styles';
import {
    InvitationIntroSareeFx,
    SAREE_OPEN_MS,
    SAREE_REVEAL_MS,
} from '@/components/invitation/invitation-intro-saree';
import {
    InvitationIntroFarmanFx,
    FARMAN_OPEN_MS,
    FARMAN_REVEAL_MS,
} from '@/components/invitation/invitation-intro-farman';
import {
    InvitationIntroPeacockFx,
    PEACOCK_OPEN_MS,
    PEACOCK_REVEAL_MS,
} from '@/components/invitation/invitation-intro-peacock';
import {
    InvitationIntroRoyalFx,
    ROYAL_OPEN_MS,
    ROYAL_REVEAL_MS,
} from '@/components/invitation/invitation-intro-royal';
import {
    InvitationIntroSilksealFx,
    SILKSEAL_OPEN_MS,
    SILKSEAL_REVEAL_MS,
} from '@/components/invitation/invitation-intro-silkseal';
import {
    InvitationIntroProposalFx,
    PROPOSAL_OPEN_MS,
    PROPOSAL_REVEAL_MS,
} from '@/components/invitation/invitation-intro-proposal';
import {
    InvitationIntroPrismFx,
    PRISM_OPEN_MS,
    PRISM_REVEAL_MS,
} from '@/components/invitation/invitation-intro-prism';
import {
    InvitationIntroBeachgoldFx,
    BEACHGOLD_OPEN_MS,
    BEACHGOLD_REVEAL_MS,
} from '@/components/invitation/invitation-intro-beachgold';
import {
    InvitationIntroBeachdawnFx,
    BEACHDAWN_OPEN_MS,
    BEACHDAWN_REVEAL_MS,
} from '@/components/invitation/invitation-intro-beachdawn';
import {
    InvitationIntroOliveFx,
    OLIVE_OPEN_MS,
    OLIVE_REVEAL_MS,
} from '@/components/invitation/invitation-intro-olive';
import {
    InvitationIntroGarnetFx,
    GARNET_OPEN_MS,
    GARNET_REVEAL_MS,
} from '@/components/invitation/invitation-intro-garnet';
import {
    InvitationIntroIvoryFx,
    IVORY_OPEN_MS,
    IVORY_REVEAL_MS,
} from '@/components/invitation/invitation-intro-ivory';
import {
    InvitationIntroCalendarFx,
    CALENDAR_OPEN_MS,
    CALENDAR_OPEN_MS_REDUCED,
    CALENDAR_REVEAL_MS,
    CALENDAR_REVEAL_MS_REDUCED,
} from '@/components/invitation/invitation-intro-calendar';
import { normalizeEventDateIso } from '@/lib/calendar-intro-months';
import { acquireDocumentScrollLock } from '@/lib/document-scroll-lock';
import { cn } from '@/lib/utils';

const TEMPLE_REVEAL_SRC = '/images/intros/temple/reveal.jpg';
const TEMPLE_FRAME_SRC = '/images/intros/temple/frame.png';
const TEMPLE_DOOR_LEFT_SRC = '/images/intros/temple/door-left.jpg';
const TEMPLE_DOOR_RIGHT_SRC = '/images/intros/temple/door-right.jpg';
/** Full door swing + site reveal under the arch */
const TEMPLE_OPEN_MS = 2400;
/** When the live site becomes visible behind opening doors */
const TEMPLE_REVEAL_MS = 520;

const LILAC_ATMOSPHERE_SRC = '/images/intros/lilac/atmosphere.jpg';
const LILAC_POCKET_SRC = '/images/intros/lilac/pocket.png';
const LILAC_CARD_SRC = '/images/intros/lilac/card.jpg';
const LILAC_SEAL_SRC = '/images/intros/lilac/seal.png';
const LILAC_FOIL_LEFT_SRC = '/images/intros/lilac/foil-left.png';
const LILAC_FOIL_RIGHT_SRC = '/images/intros/lilac/foil-right.png';
/** VID_20261127_204429_2.mp4 ≈ 2.81s end-to-end */
const LILAC_OPEN_MS = 2810;
/** Site under card once rise is clear (~mid video) */
const LILAC_REVEAL_MS = 1200;

export type InvitationIntroContent = {
    /** "OUR HONORED GUEST" */
    honoredLabel?: string;
    /** "Dear Guest" / personalized guest name */
    dearLine?: string;
    /** "Manoj & MadhuShree invite you to celebrate their wedding." */
    inviteLine?: string;
    /** Seal monogram e.g. "M & M" */
    initials?: string;
    /** Couple / hosts line for envelope card e.g. "Sachin & Aparna" */
    hostsLine?: string;
    /** Cover date line e.g. "13.12.2026" */
    dateLine?: string;
    /** ISO event date (YYYY-MM-DD) for calendar / schedule intros */
    eventDateIso?: string;
    /** Long cover date e.g. "18 NOVEMBER 2026" (temple doors) */
    dateLongLine?: string;
    /** Occasion slug used for event-aware copy / art */
    eventSlug?: string;
    /** Ceremony band e.g. "ENGAGEMENT CEREMONY" */
    ceremonyLine?: string;
    /** Cover title stack e.g. "Wedding" / "Ceremony" */
    coverTitle?: string;
    coverSubtitle?: string;
    /** Reveal card kicker e.g. "SHUBH SAGAI" / "Join us for a" */
    revealKicker?: string;
    /** Reveal card sub e.g. "THE ENGAGEMENT" */
    revealSub?: string;
    /** Reveal supporting line e.g. "With our families" */
    revealAs?: string;
    /** Reveal blurb under the name */
    revealBlurb?: string;
    /** Reveal artwork key: saree | temple | cover */
    revealArt?: 'saree' | 'temple' | 'cover';
    /** Time line e.g. "10:30 AM ONWARDS" */
    timeLine?: string;
    /** Place line for envelope card e.g. "MADURAI" */
    placeLine?: string;
    /** Preparing screen label */
    preparingLabel?: string;
    /** Preparing screen quote */
    preparingQuote?: string;
    /** Seal CTA — unique per event + locale */
    openCta?: string;
    /** Seal hint / aria-label — unique per event + locale */
    openHint?: string;
    /** Soft paper canvas */
    paper?: string;
    /** Body / heading ink */
    ink?: string;
    /** Wax seal + accent marks */
    seal?: string;
};

/** Format a celebration date like the temple-doors reference: 13.12.2026 */
export function formatIntroDateLine(raw?: string | null): string {
    const value = (raw || '').trim();
    if (!value) {
        return '';
    }
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        return `${iso[3]}.${iso[2]}.${iso[1]}`;
    }
    const dotted = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dotted) {
        return `${dotted[1].padStart(2, '0')}.${dotted[2].padStart(2, '0')}.${dotted[3]}`;
    }
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
        const dd = String(parsed.getDate()).padStart(2, '0');
        const mm = String(parsed.getMonth() + 1).padStart(2, '0');
        return `${dd}.${mm}.${parsed.getFullYear()}`;
    }
    return value;
}

/** Video-style long date: 18 NOVEMBER 2026 */
export function formatIntroDateLong(raw?: string | null): string {
    const value = (raw || '').trim();
    if (!value) {
        return '';
    }
    let d: Date | null = null;
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    } else {
        const dotted = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
        if (dotted) {
            d = new Date(Number(dotted[3]), Number(dotted[2]) - 1, Number(dotted[1]));
        } else {
            const parsed = new Date(value.includes('T') ? value : `${value}T12:00:00`);
            if (!Number.isNaN(parsed.getTime())) {
                d = parsed;
            }
        }
    }
    if (!d || Number.isNaN(d.getTime())) {
        return value.toUpperCase();
    }
    const months = [
        'JANUARY',
        'FEBRUARY',
        'MARCH',
        'APRIL',
        'MAY',
        'JUNE',
        'JULY',
        'AUGUST',
        'SEPTEMBER',
        'OCTOBER',
        'NOVEMBER',
        'DECEMBER',
    ];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

type EventIntroBand = {
    ceremonyLine: string;
    coverTitle: string;
    coverSubtitle: string;
    revealKicker: string;
    revealSub: string;
    revealAs: string;
    revealBlurb: string;
    revealArt: 'saree' | 'temple' | 'cover';
};

/** Split an event label into a two-line cover stack (e.g. "Half Saree" → ["Half", "Saree"]). */
function titleStackFromLabel(label: string, fallbackTitle: string, fallbackSub: string): [string, string] {
    const words = label
        .trim()
        .replace(/[_-]+/g, ' ')
        .split(/\s+/)
        .filter(Boolean);
    if (words.length >= 2) {
        const mid = Math.ceil(words.length / 2);
        return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    if (words.length === 1) {
        return [words[0], fallbackSub];
    }
    return [fallbackTitle, fallbackSub];
}

function ceremonyBandFor(eventSlug?: string | null, eventTitle?: string | null): EventIntroBand {
    const slug = (eventSlug || 'wedding').trim().toLowerCase().replace(/_/g, '-');
    const customTitle = (eventTitle || '').trim();

    const withTitle = (
        band: EventIntroBand,
        defaultTitle: string,
        defaultSub: string,
    ): EventIntroBand => {
        if (!customTitle) {
            return band;
        }
        const [coverTitle, coverSubtitle] = titleStackFromLabel(customTitle, defaultTitle, defaultSub);
        return {
            ...band,
            ceremonyLine: customTitle.toUpperCase(),
            coverTitle,
            coverSubtitle,
            revealSub: `THE ${customTitle.toUpperCase()}`,
        };
    };

    if (slug.includes('half-saree') || slug.includes('saree') || slug.includes('langa')) {
        return withTitle(
            {
                ceremonyLine: 'HALF SAREE',
                coverTitle: 'Half',
                coverSubtitle: 'Saree',
                revealKicker: 'Join us for a',
                revealSub: 'THE HALF SAREE',
                revealAs: 'As our beloved daughter',
                revealBlurb: 'Steps into a beautiful\nnew phase of her life.',
                revealArt: 'saree',
            },
            'Half',
            'Saree',
        );
    }
    if (slug.includes('engagement') || slug.includes('sagai')) {
        return withTitle(
            {
                ceremonyLine: 'ENGAGEMENT',
                coverTitle: 'Engagement',
                coverSubtitle: 'Celebration',
                revealKicker: 'Join us for an',
                revealSub: 'THE ENGAGEMENT',
                revealAs: 'Celebrating',
                revealBlurb: 'As they begin a\nbeautiful new chapter together.',
                revealArt: 'temple',
            },
            'Engagement',
            'Celebration',
        );
    }
    if (slug.includes('reception')) {
        return withTitle(
            {
                ceremonyLine: 'RECEPTION',
                coverTitle: 'Wedding',
                coverSubtitle: 'Reception',
                revealKicker: 'Join us for the',
                revealSub: 'THE RECEPTION',
                revealAs: 'Celebrating',
                revealBlurb: 'An evening of joy,\nmusic, and togetherness.',
                revealArt: 'temple',
            },
            'Wedding',
            'Reception',
        );
    }
    if (slug.includes('birthday')) {
        return withTitle(
            {
                ceremonyLine: 'BIRTHDAY',
                coverTitle: 'Birthday',
                coverSubtitle: 'Celebration',
                revealKicker: 'Join us for a',
                revealSub: 'THE BIRTHDAY',
                revealAs: 'Celebrating',
                revealBlurb: 'A year worth celebrating\nwith the people we love.',
                revealArt: 'cover',
            },
            'Birthday',
            'Celebration',
        );
    }
    if (slug.includes('baby') || slug.includes('naming')) {
        return withTitle(
            {
                ceremonyLine: 'BABY CELEBRATION',
                coverTitle: 'Baby',
                coverSubtitle: 'Celebration',
                revealKicker: 'Join us to',
                revealSub: 'THE CELEBRATION',
                revealAs: 'Celebrating',
                revealBlurb: 'Welcoming a little one\nwith love and blessings.',
                revealArt: 'cover',
            },
            'Baby',
            'Celebration',
        );
    }
    if (slug.includes('bridal') || slug.includes('bachelor') || slug.includes('bachelorette')) {
        return withTitle(
            {
                ceremonyLine: 'SHOWER',
                coverTitle: 'Bridal',
                coverSubtitle: 'Shower',
                revealKicker: 'Join us for a',
                revealSub: 'THE SHOWER',
                revealAs: 'Honoring',
                revealBlurb: 'Before the big day —\nlaughs, love, and celebration.',
                revealArt: 'cover',
            },
            'Bridal',
            'Shower',
        );
    }
    if (slug.includes('graduation') || slug.includes('school') || slug.includes('college') || slug.includes('alumni')) {
        return withTitle(
            {
                ceremonyLine: 'GRADUATION',
                coverTitle: 'Graduation',
                coverSubtitle: 'Day',
                revealKicker: 'Join us to',
                revealSub: 'THE GRADUATION',
                revealAs: 'Celebrating',
                revealBlurb: 'A milestone of hard work,\npride, and new beginnings.',
                revealArt: 'cover',
            },
            'Graduation',
            'Day',
        );
    }
    if (slug.includes('housewarming')) {
        return withTitle(
            {
                ceremonyLine: 'HOUSEWARMING',
                coverTitle: 'House',
                coverSubtitle: 'Warming',
                revealKicker: 'Join us for a',
                revealSub: 'THE HOUSEWARMING',
                revealAs: 'Hosted by',
                revealBlurb: 'Blessing a new home\nwith warmth and friendship.',
                revealArt: 'cover',
            },
            'House',
            'Warming',
        );
    }
    if (
        slug.includes('corporate') ||
        slug.includes('business') ||
        slug.includes('conference') ||
        slug.includes('seminar') ||
        slug.includes('workshop') ||
        slug.includes('product-launch')
    ) {
        return withTitle(
            {
                ceremonyLine: 'CORPORATE EVENT',
                coverTitle: 'Corporate',
                coverSubtitle: 'Event',
                revealKicker: 'You are invited to',
                revealSub: 'THE EVENT',
                revealAs: 'Presented by',
                revealBlurb: 'An evening of ideas,\nconnection, and celebration.',
                revealArt: 'cover',
            },
            'Corporate',
            'Event',
        );
    }
    if (slug.includes('party') || slug.includes('reunion') || slug.includes('dinner') || slug.includes('farewell')) {
        return withTitle(
            {
                ceremonyLine: 'CELEBRATION',
                coverTitle: 'Party',
                coverSubtitle: 'Night',
                revealKicker: 'Join us for a',
                revealSub: 'THE PARTY',
                revealAs: 'Hosted by',
                revealBlurb: 'Good company, great vibes,\nand a night to remember.',
                revealArt: 'cover',
            },
            'Party',
            'Night',
        );
    }
    if (
        slug.includes('memorial') ||
        slug.includes('religious') ||
        slug.includes('baptism') ||
        slug.includes('christening') ||
        slug.includes('temple') ||
        slug.includes('church') ||
        slug.includes('prayer')
    ) {
        return withTitle(
            {
                ceremonyLine: 'SACRED GATHERING',
                coverTitle: 'Sacred',
                coverSubtitle: 'Gathering',
                revealKicker: 'Join us for a',
                revealSub: 'THE GATHERING',
                revealAs: 'In honor of',
                revealBlurb: 'A moment of grace,\ngratitude, and togetherness.',
                revealArt: 'temple',
            },
            'Sacred',
            'Gathering',
        );
    }
    if (slug.includes('mehendi') || slug.includes('haldi') || slug.includes('sangeet')) {
        const label = slug.includes('mehendi')
            ? 'Mehendi'
            : slug.includes('haldi')
              ? 'Haldi'
              : 'Sangeet';
        return withTitle(
            {
                ceremonyLine: label.toUpperCase(),
                coverTitle: label,
                coverSubtitle: 'Night',
                revealKicker: 'Join us for a',
                revealSub: `THE ${label.toUpperCase()}`,
                revealAs: 'Celebrating',
                revealBlurb: 'Color, music, and\njoy before the big day.',
                revealArt: 'temple',
            },
            label,
            'Night',
        );
    }
    if (slug.includes('wedding')) {
        return withTitle(
            {
                ceremonyLine: 'WEDDING',
                coverTitle: 'Wedding',
                coverSubtitle: 'Day',
                revealKicker: 'Join us for a',
                revealSub: 'THE WEDDING',
                revealAs: 'Celebrating',
                revealBlurb: 'As two hearts begin\na lifetime together.',
                revealArt: 'temple',
            },
            'Wedding',
            'Day',
        );
    }

    // Unknown / custom event — derive copy from slug when no title is provided
    const slugLabel = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const [fallbackTitle, fallbackSub] = titleStackFromLabel(slugLabel || 'You Are', 'You Are', 'Invited');
    return withTitle(
        {
            ceremonyLine: (slugLabel || 'Celebration').toUpperCase(),
            coverTitle: fallbackTitle,
            coverSubtitle: fallbackSub,
            revealKicker: 'Join us for',
            revealSub: `THE ${(slugLabel || 'CELEBRATION').toUpperCase()}`,
            revealAs: 'Celebrating with',
            revealBlurb: 'A special gathering\nwith the people who matter.',
            revealArt: 'cover',
        },
        fallbackTitle,
        fallbackSub,
    );
}

export type InvitationIntroPhase = 'preparing' | 'cover' | 'opening' | 'done';

export function invitationInitials(hosts: string, fallback = '·'): string {
    const parts = hosts
        .split(/\s*&\s*|\s+and\s+/i)
        .map((part) => part.trim())
        .filter(Boolean);
    if (parts.length >= 2) {
        const a = parts[0][0] ?? '';
        const b = parts[1][0] ?? '';
        return a && b ? `${a.toUpperCase()} & ${b.toUpperCase()}` : fallback;
    }
    const single = parts[0] ?? '';
    const words = single.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
        return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return (single.slice(0, 2) || fallback).toUpperCase();
}

/** Temple cover monogram — interlaced initials without ampersand (HR). */
export function templeMonogram(initials?: string | null, fallback = '··'): string {
    const letters = (initials || '')
        .replace(/[^A-Za-z]/g, '')
        .toUpperCase()
        .slice(0, 2);
    return letters.length >= 2 ? letters : fallback;
}

export function formatIntroPlaceLine(raw?: string | null): string {
    return (raw || '').trim().toUpperCase();
}

/** Spaced date for lilac card: 13 . 12 . 2026 */
export function formatIntroDateSpaced(raw?: string | null): string {
    const dotted = formatIntroDateLine(raw);
    return dotted ? dotted.replace(/\./g, ' . ') : '';
}

/** Time line for saree reveal: 10:30 AM ONWARDS */
export function formatIntroTimeLine(raw?: string | null): string {
    const value = (raw || '').trim();
    if (!value) {
        return '';
    }
    const match = value.match(/^(\d{1,2}):(\d{2})/);
    if (!match) {
        return value.toUpperCase();
    }
    let hours = Number(match[1]);
    const minutes = match[2];
    const suffix = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${suffix} ONWARDS`;
}

export function buildInvitationIntroContent(input: {
    eventSlug?: string | null;
    /** Optional display title for the event currently being edited (overrides slug defaults). */
    eventTitle?: string | null;
    locale?: string | null;
    hosts?: string | null;
    guestName?: string | null;
    paper?: string | null;
    ink?: string | null;
    seal?: string | null;
    inviteLine?: string | null;
    preparingQuote?: string | null;
    date?: string | null;
    time?: string | null;
    place?: string | null;
}): InvitationIntroContent {
    const copy = introCopyFor(input.eventSlug, input.locale);
    const hosts = (input.hosts || '').trim() || copy.youAreInvited;
    const guest = (input.guestName || '').trim() || 'Guest';
    const ceremony = ceremonyBandFor(input.eventSlug, input.eventTitle);

    return {
        honoredLabel: copy.honoredLabel.toUpperCase(),
        dearLine: `${copy.dearPrefix} ${guest}`,
        inviteLine: input.inviteLine?.trim() || `${hosts} ${copy.inviteVerb}.`,
        initials: invitationInitials(hosts),
        hostsLine: hosts,
        eventSlug: (input.eventSlug || 'custom').trim().toLowerCase() || 'custom',
        dateLine: formatIntroDateLine(input.date),
        eventDateIso: normalizeEventDateIso(input.date) || undefined,
        dateLongLine: formatIntroDateLong(input.date),
        ceremonyLine: ceremony.ceremonyLine,
        coverTitle: ceremony.coverTitle,
        coverSubtitle: ceremony.coverSubtitle,
        revealKicker: ceremony.revealKicker,
        revealSub: ceremony.revealSub,
        revealAs: ceremony.revealAs,
        revealBlurb: ceremony.revealBlurb,
        revealArt: ceremony.revealArt,
        timeLine: formatIntroTimeLine(input.time),
        placeLine: formatIntroPlaceLine(input.place),
        preparingLabel: copy.preparingLabel,
        preparingQuote: input.preparingQuote?.trim() || copy.preparingQuote,
        openCta: copy.openCta,
        openHint: copy.openHint,
        paper: input.paper?.trim() || '#f9ebe7',
        ink: input.ink?.trim() || '#7a514d',
        seal: input.seal?.trim() || '#a67068',
    };
}

function IntroCoverCopy({
    content,
    compact,
    styleId,
}: {
    content: InvitationIntroContent;
    compact?: boolean;
    styleId?: IntroStyleId;
}) {
    if (
        styleId === 'lilac' ||
        styleId === 'saree' ||
        styleId === 'farman' ||
        styleId === 'peacock' ||
        styleId === 'royal' ||
        styleId === 'silkseal' ||
        styleId === 'proposal' ||
        styleId === 'prism' ||
        styleId === 'beachgold' ||
        styleId === 'beachdawn' ||
        styleId === 'olive' ||
        styleId === 'garnet' ||
        styleId === 'ivory' ||
        styleId === 'calendar'
    ) {
        // Cover typography lives inside the FX layer.
        return null;
    }

    if (styleId === 'temple') {
        const dateLabel = content.dateLongLine || content.dateLine;
        const occasion = content.ceremonyLine || 'WEDDING';
        return (
            <div
                className={cn(
                    'invitation-intro-temple-copy',
                    compact && 'invitation-intro-temple-copy--compact',
                )}
            >
                <p className="invitation-intro-temple-mono" aria-hidden={compact || undefined}>
                    {templeMonogram(content.initials)}
                </p>
                <p className="invitation-intro-temple-hearts">With all our hearts</p>
                <h2 className="invitation-intro-temple-title">You are invited</h2>
                <p className="invitation-intro-temple-to">to</p>
                <p className="invitation-intro-temple-ceremony">{occasion}</p>
                <p className="invitation-intro-temple-of">of</p>
                {content.hostsLine ? (
                    <p className="invitation-intro-temple-hosts">{content.hostsLine}</p>
                ) : null}
                {dateLabel ? <p className="invitation-intro-temple-date">{dateLabel}</p> : null}
            </div>
        );
    }

    return (
        <div className="invitation-intro-copy">
            <p
                className={cn(
                    'invitation-intro-copy-label tracking-[0.36em] uppercase',
                    compact ? 'text-[7px]' : 'text-[10px] sm:text-[11px]',
                )}
            >
                {content.honoredLabel || 'OUR HONORED GUEST'}
            </p>
            <h2
                className={cn(
                    'invitation-intro-copy-title mt-3 font-serif leading-none font-light tracking-tight',
                    compact ? 'text-[1.15rem]' : 'mt-4 text-[2.35rem] sm:text-[3rem]',
                )}
            >
                {content.dearLine || 'Dear Guest'}
            </h2>
            <span className="invitation-intro-diamond mt-4" aria-hidden />
            <p
                className={cn(
                    'invitation-intro-copy-body mt-4 max-w-md font-serif leading-relaxed italic',
                    compact ? 'text-[9px] leading-4' : 'mt-5 text-[14px] leading-7 sm:text-[15px]',
                )}
            >
                {content.inviteLine}
            </p>
        </div>
    );
}

type TempleRipple = { id: number; x: number; y: number };

/** Split "A & B" / "A and B" into stacked video-style host lines. */
function lilacHostParts(hostsLine?: string): [string, string] | null {
    const parts = (hostsLine || '')
        .split(/\s*&\s*|\s+and\s+/i)
        .map((part) => part.trim())
        .filter(Boolean);
    if (parts.length >= 2) {
        return [parts[0], parts[1]];
    }
    return null;
}

function LilacCardCopy({ content }: { content: InvitationIntroContent }) {
    const hosts = lilacHostParts(content.hostsLine);
    const date = content.dateLine ? content.dateLine.replace(/\./g, ' . ') : '';

    return (
        <div className="invitation-intro-lilac-card-copy">
            <p className="invitation-intro-lilac-card-eyebrow">Together with our families</p>
            {hosts ? (
                <div className="invitation-intro-lilac-card-hosts">
                    <span className="invitation-intro-lilac-card-name">{hosts[0]}</span>
                    <span className="invitation-intro-lilac-card-amp" aria-hidden>
                        &
                    </span>
                    <span className="invitation-intro-lilac-card-name">{hosts[1]}</span>
                </div>
            ) : (
                <h2 className="invitation-intro-lilac-card-names">{content.hostsLine || 'You are invited'}</h2>
            )}
            {date ? <p className="invitation-intro-lilac-card-date">{date}</p> : null}
            {content.placeLine ? (
                <p className="invitation-intro-lilac-card-place">{content.placeLine}</p>
            ) : null}
        </div>
    );
}

function LilacSealButton({
    initials,
    opening,
    onOpen,
    compact,
    hint,
}: {
    initials?: string;
    opening: boolean;
    onOpen: () => void;
    compact?: boolean;
    hint: string;
}) {
    const [ripples, setRipples] = useState<TempleRipple[]>([]);
    const mono = templeMonogram(initials);

    function spawnRipple(event: ReactPointerEvent<HTMLElement>): void {
        const rect = event.currentTarget.getBoundingClientRect();
        const id = event.timeStamp;
        setRipples((prev) => [...prev.slice(-2), { id, x: event.clientX - rect.left, y: event.clientY - rect.top }]);
        window.setTimeout(() => {
            setRipples((prev) => prev.filter((ripple) => ripple.id !== id));
        }, 700);
    }

    const className = cn(
        // `.absolute` keeps ui-ripple from forcing position:relative on the seal.
        'invitation-intro-lilac-seal absolute',
        compact && 'invitation-intro-lilac-seal--compact',
        opening && 'invitation-intro-lilac-seal--opening',
    );

    const body = (
        <>
            <img src={LILAC_SEAL_SRC} alt="" className="invitation-intro-lilac-seal-img" draggable={false} />
            <span className="invitation-intro-lilac-seal-ring" aria-hidden />
            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className="invitation-intro-lilac-seal-ripple"
                          style={{ left: ripple.x, top: ripple.y }}
                          aria-hidden
                      />
                  ))
                : null}
            <span className="invitation-intro-lilac-seal-mono">{mono}</span>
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

function TempleOpenPill({
    opening,
    onOpen,
    compact,
    cta,
    hint,
}: {
    opening: boolean;
    onOpen: () => void;
    compact?: boolean;
    cta: string;
    hint: string;
}) {
    const [ripples, setRipples] = useState<TempleRipple[]>([]);

    function spawnRipple(event: ReactPointerEvent<HTMLElement>): void {
        const rect = event.currentTarget.getBoundingClientRect();
        const id = event.timeStamp;
        const next = {
            id,
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
        };
        setRipples((prev) => [...prev.slice(-2), next]);
        window.setTimeout(() => {
            setRipples((prev) => prev.filter((ripple) => ripple.id !== id));
        }, 700);
    }

    function handlePointerDown(event: ReactPointerEvent<HTMLElement>): void {
        if (opening || compact) {
            return;
        }
        spawnRipple(event);
    }

    function handleActivate(event: { stopPropagation: () => void }): void {
        event.stopPropagation();
        if (opening) {
            return;
        }
        onOpen();
    }

    const className = cn(
        'invitation-intro-temple-pill',
        compact && 'invitation-intro-temple-pill--compact',
        opening && 'invitation-intro-temple-pill--opening',
    );

    const body = (
        <>
            <span className="invitation-intro-temple-pill-sheen" aria-hidden />
            <span className="invitation-intro-temple-pill-glow" aria-hidden />
            {!compact
                ? ripples.map((ripple) => (
                      <span
                          key={ripple.id}
                          className="invitation-intro-temple-pill-ripple"
                          style={{ left: ripple.x, top: ripple.y }}
                          aria-hidden
                      />
                  ))
                : null}
            <span className="invitation-intro-temple-pill-label">
                {compact ? cta : 'OPEN THE INVITATION'}
            </span>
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
            disabled={opening}
            onPointerDown={handlePointerDown}
            onClick={handleActivate}
        >
            {body}
        </button>
    );
}

function IntroCta({
    styleId,
    initials,
    opening,
    onOpen,
    compact,
    openCta,
    openHint,
}: {
    styleId: IntroStyleId;
    initials?: string;
    opening: boolean;
    onOpen: () => void;
    compact?: boolean;
    openCta?: string;
    openHint?: string;
}) {
    const cta = (openCta || 'Open').trim();
    const hint = (openHint || 'tap to open the invitation').trim();

    if (
        styleId === 'lilac' ||
        styleId === 'saree' ||
        styleId === 'farman' ||
        styleId === 'peacock' ||
        styleId === 'royal' ||
        styleId === 'silkseal' ||
        styleId === 'proposal' ||
        styleId === 'prism' ||
        styleId === 'beachgold' ||
        styleId === 'beachdawn' ||
        styleId === 'olive' ||
        styleId === 'garnet' ||
        styleId === 'ivory' ||
        styleId === 'calendar'
    ) {
        // Seal lives inside the FX stage so it animates with the cover.
        return null;
    }

    if (styleId === 'temple') {
        return (
            <TempleOpenPill
                opening={opening}
                onOpen={onOpen}
                compact={compact}
                cta={cta}
                hint={hint}
            />
        );
    }

    const className = cn(
        'invitation-intro-seal mt-8 touch-manipulation select-none',
        compact && 'invitation-intro-seal--compact mt-4',
        opening && 'invitation-intro-seal--break',
    );
    const body = (
        <>
            <span className="invitation-intro-seal-ring" aria-hidden />
            <span className="relative z-[1] flex flex-col items-center justify-center gap-1">
                <span
                    className={cn(
                        'font-serif leading-none tracking-wide text-white',
                        compact ? 'text-[0.85rem]' : 'text-[1.35rem]',
                    )}
                >
                    {initials || '·'}
                </span>
                <span
                    className={cn(
                        'font-semibold tracking-[0.18em] text-white/95 uppercase',
                        compact ? 'text-[6px]' : 'text-[9px]',
                    )}
                >
                    {cta}
                </span>
            </span>
        </>
    );

    // Compact thumbs sit inside a selectable card button — never nest <button>.
    if (compact) {
        return (
            <span className={className} aria-hidden>
                {body}
            </span>
        );
    }

    return (
        <button type="button" onClick={onOpen} className={className} aria-label={hint}>
            {body}
        </button>
    );
}

/**
 * Product intro: preparing → cover → open animation → reveal site.
 * `style` picks one of ten unique open animations.
 */
export function InvitationIntro({
    content,
    style = DEFAULT_INTRO_STYLE,
    active = true,
    showPreparing = true,
    preparingMs = 900,
    autoOpen = false,
    autoOpenMs = 900,
    fullscreen = false,
    compact = false,
    loop = false,
    onReveal,
    onOpened,
    className,
}: {
    content: InvitationIntroContent;
    style?: IntroStyleId | string | null;
    /** When false, skip mounting (already opened this session). */
    active?: boolean;
    showPreparing?: boolean;
    preparingMs?: number;
    /** Studio canvases can auto-open after cover shows. */
    autoOpen?: boolean;
    autoOpenMs?: number;
    /** Public View site — pin overlay to the viewport. */
    fullscreen?: boolean;
    /** Tiny card thumbnails in the editor picker. */
    compact?: boolean;
    /** Replay preparing → cover → open forever (picker thumb). */
    loop?: boolean;
    /** Fires mid-open so the live site can show behind temple doors. */
    onReveal?: () => void;
    onOpened?: () => void;
    className?: string;
}) {
    const styleId = resolveIntroStyleId(style);
    const isTemple = styleId === 'temple';
    const isLilac = styleId === 'lilac';
    const isSaree = styleId === 'saree';
    const isFarman = styleId === 'farman';
    const isPeacock = styleId === 'peacock';
    const isRoyal = styleId === 'royal';
    const isSilkseal = styleId === 'silkseal';
    const isProposal = styleId === 'proposal';
    const isPrism = styleId === 'prism';
    const isBeachgold = styleId === 'beachgold';
    const isBeachdawn = styleId === 'beachdawn';
    const isOlive = styleId === 'olive';
    const isGarnet = styleId === 'garnet';
    const isIvory = styleId === 'ivory';
    const isCalendar = styleId === 'calendar';
    const isSpecialtyFx =
        isTemple ||
        isLilac ||
        isSaree ||
        isFarman ||
        isPeacock ||
        isRoyal ||
        isSilkseal ||
        isProposal ||
        isPrism ||
        isBeachgold ||
        isBeachdawn ||
        isOlive ||
        isGarnet ||
        isIvory ||
        isCalendar;
    const [phase, setPhase] = useState<InvitationIntroPhase>(
        active ? (showPreparing ? 'preparing' : 'cover') : 'done',
    );

    const palette = useMemo(
        () => ({
            paper: content.paper || '#f9ebe7',
            ink: content.ink || '#7a514d',
            seal: content.seal || '#a67068',
            muted: content.ink || '#7a514d',
        }),
        [content.ink, content.paper, content.seal],
    );

    useEffect(() => {
        if (!active) {
            setPhase('done');
            return;
        }
        setPhase(showPreparing ? 'preparing' : 'cover');
    }, [
        active,
        showPreparing,
        content.initials,
        content.inviteLine,
        content.openCta,
        content.preparingLabel,
        content.dearLine,
        content.dateLine,
        content.hostsLine,
        content.placeLine,
        styleId,
    ]);

    useEffect(() => {
        if (phase !== 'preparing') {
            return;
        }
        const timer = window.setTimeout(() => setPhase('cover'), preparingMs);
        return () => window.clearTimeout(timer);
    }, [phase, preparingMs]);

    useEffect(() => {
        if (phase !== 'cover' || !autoOpen) {
            return;
        }
        const timer = window.setTimeout(() => setPhase('opening'), autoOpenMs);
        return () => window.clearTimeout(timer);
    }, [phase, autoOpen, autoOpenMs]);

    useEffect(() => {
        if (phase !== 'opening') {
            return;
        }

        const reducedMotion =
            typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const openMs = isCalendar
            ? reducedMotion
                ? CALENDAR_OPEN_MS_REDUCED
                : CALENDAR_OPEN_MS
            : isTemple
              ? TEMPLE_OPEN_MS
              : isLilac
                ? LILAC_OPEN_MS
                : isSaree
                  ? SAREE_OPEN_MS
                  : isFarman
                    ? FARMAN_OPEN_MS
                    : isPeacock
                      ? PEACOCK_OPEN_MS
                      : isRoyal
                        ? ROYAL_OPEN_MS
                        : isSilkseal
                          ? SILKSEAL_OPEN_MS
                          : isProposal
                            ? PROPOSAL_OPEN_MS
                            : isPrism
                              ? PRISM_OPEN_MS
                              : isBeachgold
                                ? BEACHGOLD_OPEN_MS
                                : isBeachdawn
                                  ? BEACHDAWN_OPEN_MS
                                  : isOlive
                                    ? OLIVE_OPEN_MS
                                    : isGarnet
                                      ? GARNET_OPEN_MS
                                      : isIvory
                                        ? IVORY_OPEN_MS
                                        : compact
                                          ? 950
                                          : 1350;
        const revealDelay = isCalendar
            ? reducedMotion
                ? CALENDAR_REVEAL_MS_REDUCED
                : CALENDAR_REVEAL_MS
            : isTemple
              ? TEMPLE_REVEAL_MS
              : isLilac
                ? LILAC_REVEAL_MS
                : isSaree
                  ? SAREE_REVEAL_MS
                  : isFarman
                    ? FARMAN_REVEAL_MS
                    : isPeacock
                      ? PEACOCK_REVEAL_MS
                      : isRoyal
                        ? ROYAL_REVEAL_MS
                        : isSilkseal
                          ? SILKSEAL_REVEAL_MS
                          : isProposal
                            ? PROPOSAL_REVEAL_MS
                            : isPrism
                              ? PRISM_REVEAL_MS
                              : isBeachgold
                                ? BEACHGOLD_REVEAL_MS
                                : isBeachdawn
                                  ? BEACHDAWN_REVEAL_MS
                                  : isOlive
                                    ? OLIVE_REVEAL_MS
                                    : isGarnet
                                      ? GARNET_REVEAL_MS
                                      : isIvory
                                        ? IVORY_REVEAL_MS
                                        : undefined;
        const revealTimer =
            revealDelay !== undefined && onReveal
                ? window.setTimeout(() => {
                      onReveal();
                  }, revealDelay)
                : undefined;
        // Start site zoom-out near the end of the exit so it overlaps the fade — no dead gap.
        const openLeadMs = Math.min(160, Math.max(0, Math.round(openMs * 0.08)));
        const timer = window.setTimeout(() => {
            if (loop) {
                setPhase(showPreparing ? 'preparing' : 'cover');
                return;
            }
            setPhase('done');
            onOpened?.();
        }, Math.max(0, openMs - openLeadMs));
        return () => {
            window.clearTimeout(timer);
            if (revealTimer !== undefined) {
                window.clearTimeout(revealTimer);
            }
        };
    }, [
        phase,
        onOpened,
        onReveal,
        loop,
        showPreparing,
        compact,
        isTemple,
        isLilac,
        isSaree,
        isFarman,
        isPeacock,
        isRoyal,
        isSilkseal,
        isProposal,
        isPrism,
        isBeachgold,
        isBeachdawn,
        isOlive,
        isGarnet,
        isIvory,
        isCalendar,
    ]);

    useEffect(() => {
        if (!fullscreen || !active || phase === 'done') {
            return;
        }

        return acquireDocumentScrollLock();
    }, [fullscreen, active, phase]);

    if (!active || phase === 'done') {
        return null;
    }

    function open(): void {
        if (phase === 'opening' || phase === 'done') {
            return;
        }
        setPhase('opening');
    }

    /** Skip cover or mid-open calendar timeline and land on the live site. */
    function skipIntro(): void {
        if (phase === 'done') {
            return;
        }
        onReveal?.();
        if (loop) {
            setPhase(showPreparing ? 'preparing' : 'cover');
            return;
        }
        setPhase('done');
        onOpened?.();
    }

    const opening = phase === 'opening';
    const pad = compact ? 'px-3' : 'px-6';

    return (
        <div
            className={cn(
                'invitation-intro inset-0 z-[50] overflow-hidden',
                `invitation-intro--${styleId}`,
                fullscreen ? 'fixed' : 'absolute',
                opening && 'invitation-intro--opening',
                compact && 'invitation-intro--compact',
                className,
            )}
            style={
                {
                    ['--intro-paper' as string]: palette.paper,
                    ['--intro-ink' as string]: palette.ink,
                    ['--intro-seal' as string]: palette.seal,
                    ['--intro-muted' as string]: palette.muted,
                } as CSSProperties
            }
            role={compact ? undefined : 'dialog'}
            aria-modal={compact ? undefined : true}
            aria-label={
                compact
                    ? undefined
                    : isOlive
                      ? 'Tap to open'
                      : content.openHint || content.openCta || 'Open invitation'
            }
            aria-hidden={compact || undefined}
        >
            {phase === 'preparing' ? (
                <div
                    className={cn(
                        'invitation-intro-preparing absolute inset-0 flex flex-col items-center justify-center text-center',
                        pad,
                    )}
                >
                    <div className={cn('invitation-intro-mono', compact && 'invitation-intro-mono--compact')} aria-hidden>
                        <span>{content.initials || '·'}</span>
                    </div>
                    <p
                        className={cn(
                            'invitation-intro-copy-label font-medium tracking-[0.34em] uppercase',
                            compact ? 'mt-3 text-[6px]' : 'mt-8 text-[11px]',
                        )}
                    >
                        {isOlive
                            ? 'Preparing your invitation'
                            : content.preparingLabel || 'Preparing your invitation'}
                    </p>
                    {!compact ? (
                        <>
                            <span className="invitation-intro-diamond mt-5" aria-hidden />
                            <p className="invitation-intro-copy-body mt-5 max-w-sm font-serif text-[15px] italic">
                                “
                                {isOlive
                                    ? 'The beginning of forever…'
                                    : content.preparingQuote || 'The beginning of forever…'}
                                ”
                            </p>
                        </>
                    ) : null}
                    <div className={cn('invitation-intro-dots', compact ? 'mt-4' : 'mt-10')} aria-hidden>
                        <span />
                        <span />
                        <span />
                    </div>
                </div>
            ) : (
                <>
                    {/* Decorative layers sit behind the panel; specialty seals are interactive inside FX. */}
                    <div
                        className={cn(
                            'invitation-intro-fx absolute inset-0 z-0',
                            styleId === 'lilac' ||
                            styleId === 'saree' ||
                            styleId === 'farman' ||
                            styleId === 'peacock' ||
                            styleId === 'royal' ||
                            styleId === 'silkseal' ||
                            styleId === 'proposal' ||
                            styleId === 'prism' ||
                            styleId === 'beachgold' ||
                            styleId === 'beachdawn' ||
                            styleId === 'olive' ||
                            styleId === 'garnet' ||
                            styleId === 'ivory' ||
                            styleId === 'calendar'
                                ? 'pointer-events-auto'
                                : 'pointer-events-none',
                        )}
                        aria-hidden={
                            (styleId === 'lilac' ||
                                styleId === 'saree' ||
                                styleId === 'farman' ||
                                styleId === 'peacock' ||
                                styleId === 'royal' ||
                                styleId === 'silkseal' ||
                                styleId === 'proposal' ||
                                styleId === 'prism' ||
                                styleId === 'beachgold' ||
                                styleId === 'beachdawn' ||
                                styleId === 'olive' ||
                                styleId === 'garnet' ||
                                styleId === 'ivory' ||
                                styleId === 'calendar') &&
                            !compact
                                ? undefined
                                : true
                        }
                    >
                        {styleId === 'lilac' ? (
                            <div
                                className={cn(
                                    'invitation-intro-lilac absolute inset-0',
                                    opening && 'invitation-intro-lilac--opening',
                                )}
                            >
                                <div className="invitation-intro-lilac-atmosphere">
                                    <img
                                        src={LILAC_ATMOSPHERE_SRC}
                                        alt=""
                                        className="invitation-intro-lilac-atmosphere-img"
                                        draggable={false}
                                    />
                                    <span className="invitation-intro-lilac-leaf-shadow" />
                                    <span className="invitation-intro-lilac-glow" />
                                </div>
                                <div className="invitation-intro-lilac-stage">
                                    <div className="invitation-intro-lilac-rig">
                                        {/*
                                          Opaque shell: back + throat kill atmosphere gaps while the
                                          V-flap swings through edge-on. Stack = back → card → pocket → flap.
                                        */}
                                        <div className="invitation-intro-lilac-shell">
                                            <span className="invitation-intro-lilac-back" aria-hidden />
                                            <div className="invitation-intro-lilac-well">
                                                <div className="invitation-intro-lilac-card">
                                                    <img
                                                        src={LILAC_CARD_SRC}
                                                        alt=""
                                                        className="invitation-intro-lilac-card-img"
                                                        draggable={false}
                                                    />
                                                    <LilacCardCopy content={content} />
                                                </div>
                                            </div>
                                            {/*
                                              Video mid-open: FRONT V + seal stay while the card
                                              rises behind them. Top flap tucks away quickly.
                                            */}
                                            <div className="invitation-intro-lilac-pocket">
                                                <img
                                                    src={LILAC_POCKET_SRC}
                                                    alt=""
                                                    className="invitation-intro-lilac-pocket-img"
                                                    draggable={false}
                                                />
                                                <img
                                                    src={LILAC_FOIL_LEFT_SRC}
                                                    alt=""
                                                    className="invitation-intro-lilac-foil invitation-intro-lilac-foil--left"
                                                    draggable={false}
                                                />
                                                <img
                                                    src={LILAC_FOIL_RIGHT_SRC}
                                                    alt=""
                                                    className="invitation-intro-lilac-foil invitation-intro-lilac-foil--right"
                                                    draggable={false}
                                                />
                                            </div>
                                            <div className="invitation-intro-lilac-flap">
                                                <span className="invitation-intro-lilac-flap-face" />
                                                <span className="invitation-intro-lilac-flap-lining" />
                                                <span className="invitation-intro-lilac-flap-edge" />
                                            </div>
                                            <LilacSealButton
                                                initials={content.initials}
                                                opening={opening}
                                                onOpen={open}
                                                compact={compact}
                                                hint={content.openHint || 'Tap the seal to open'}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <span className="invitation-intro-lilac-bloom" aria-hidden />
                                {!compact ? (
                                    <p className="invitation-intro-lilac-hint">Tap the seal to open</p>
                                ) : null}
                            </div>
                        ) : null}

                        {styleId === 'saree' ? (
                            <InvitationIntroSareeFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'farman' ? (
                            <InvitationIntroFarmanFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'peacock' ? (
                            <InvitationIntroPeacockFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'royal' ? (
                            <InvitationIntroRoyalFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'silkseal' ? (
                            <InvitationIntroSilksealFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'proposal' ? (
                            <InvitationIntroProposalFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'prism' ? (
                            <InvitationIntroPrismFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'beachgold' ? (
                            <InvitationIntroBeachgoldFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'beachdawn' ? (
                            <InvitationIntroBeachdawnFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'olive' ? (
                            <InvitationIntroOliveFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'garnet' ? (
                            <InvitationIntroGarnetFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'ivory' ? (
                            <InvitationIntroIvoryFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                            />
                        ) : null}

                        {styleId === 'calendar' ? (
                            <InvitationIntroCalendarFx
                                content={content}
                                opening={opening}
                                compact={compact}
                                onOpen={open}
                                onSkip={skipIntro}
                            />
                        ) : null}

                        {styleId === 'temple' ? (
                            <div
                                className={cn(
                                    'invitation-intro-temple absolute inset-0',
                                    opening && 'invitation-intro-temple--opening',
                                )}
                            >
                                <div className="invitation-intro-temple-sky">
                                    <img
                                        src={TEMPLE_REVEAL_SRC}
                                        alt=""
                                        className="invitation-intro-temple-sky-img"
                                        draggable={false}
                                    />
                                    <span className="invitation-intro-temple-rays" />
                                    <span className="invitation-intro-temple-bloom" />
                                    <div
                                        className={cn(
                                            'invitation-intro-temple-card',
                                            opening && 'invitation-intro-temple-card--visible',
                                        )}
                                        aria-hidden={!opening}
                                    >
                                        <p className="invitation-intro-temple-card-shloka">
                                            Vakratunda Mahakaya
                                            <br />
                                            Suryakoti Samaprabha
                                        </p>
                                        <span className="invitation-intro-temple-card-rule" />
                                        <p className="invitation-intro-temple-card-blessing">
                                            May every new beginning be blessed
                                        </p>
                                        <p className="invitation-intro-temple-card-names">
                                            {content.hostsLine || 'You are invited'}
                                        </p>
                                        <span className="invitation-intro-temple-card-rule" />
                                        <p className="invitation-intro-temple-card-kicker">
                                            {content.revealKicker || 'SHUBH VIVAH'}
                                        </p>
                                        <p className="invitation-intro-temple-card-sub">
                                            {content.revealSub || 'THE WEDDING'}
                                        </p>
                                        {content.dateLongLine || content.dateLine ? (
                                            <p className="invitation-intro-temple-card-date">
                                                {content.dateLongLine || content.dateLine}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                                <div className="invitation-intro-temple-stage">
                                    <div className="invitation-intro-temple-leaf invitation-intro-temple-leaf--left">
                                        <img
                                            src={TEMPLE_DOOR_RIGHT_SRC}
                                            alt=""
                                            draggable={false}
                                            className="invitation-intro-temple-leaf-img invitation-intro-temple-leaf-img--left"
                                        />
                                        <span className="invitation-intro-temple-leaf-face" />
                                    </div>
                                    <div className="invitation-intro-temple-leaf invitation-intro-temple-leaf--right">
                                        <img
                                            src={TEMPLE_DOOR_RIGHT_SRC}
                                            alt=""
                                            draggable={false}
                                            className="invitation-intro-temple-leaf-img invitation-intro-temple-leaf-img--right"
                                        />
                                        <span className="invitation-intro-temple-leaf-face" />
                                    </div>
                                    <span className="invitation-intro-temple-seam" />
                                </div>
                                <img
                                    src={TEMPLE_FRAME_SRC}
                                    alt=""
                                    className="invitation-intro-temple-frame"
                                    draggable={false}
                                />
                                <div className="invitation-intro-temple-dust" aria-hidden>
                                    {Array.from({ length: 8 }, (_, i) => (
                                        <span
                                            key={i}
                                            className={`invitation-intro-temple-mote invitation-intro-temple-mote--${i}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {styleId === 'gatefold' ? (
                            <div className="invitation-intro-doors absolute inset-0">
                                <div className="invitation-intro-door invitation-intro-door--left" />
                                <div className="invitation-intro-door invitation-intro-door--right" />
                                <div className="invitation-intro-seam" />
                            </div>
                        ) : null}

                        {styleId === 'lumen' ? (
                            <div className="invitation-intro-lumen absolute inset-0">
                                <span className="invitation-intro-lumen-glow" />
                                <span className="invitation-intro-lumen-ring invitation-intro-lumen-ring--a" />
                                <span className="invitation-intro-lumen-ring invitation-intro-lumen-ring--b" />
                                <span className="invitation-intro-lumen-ring invitation-intro-lumen-ring--c" />
                            </div>
                        ) : null}

                        {styleId === 'velvet' ? (
                            <div className="invitation-intro-velvet absolute inset-0">
                                <div className="invitation-intro-velvet-lid invitation-intro-velvet-lid--top" />
                                <div className="invitation-intro-velvet-lid invitation-intro-velvet-lid--bottom" />
                                <div className="invitation-intro-velvet-hinge" />
                            </div>
                        ) : null}

                        {styleId === 'orchid' ? (
                            <div className="invitation-intro-orchid absolute inset-0">
                                <span className="invitation-intro-orchid-wash" />
                                <span className="invitation-intro-orchid-vine invitation-intro-orchid-vine--left" />
                                <span className="invitation-intro-orchid-vine invitation-intro-orchid-vine--right" />
                                <span className="invitation-intro-orchid-bloom invitation-intro-orchid-bloom--a" />
                                <span className="invitation-intro-orchid-bloom invitation-intro-orchid-bloom--b" />
                            </div>
                        ) : null}

                        {styleId === 'noir' ? (
                            <div className="invitation-intro-noir absolute inset-0">
                                <span className="invitation-intro-noir-stage" />
                                {[0, 1, 2, 3, 4, 5].map((i) => (
                                    <span key={i} className={`invitation-intro-noir-blade invitation-intro-noir-blade--${i}`} />
                                ))}
                            </div>
                        ) : null}

                        {styleId === 'atelier' ? (
                            <div className="invitation-intro-atelier absolute inset-0">
                                <span className="invitation-intro-atelier-linen" />
                                <span className="invitation-intro-atelier-shadow" />
                                <span className="invitation-intro-atelier-edge" />
                            </div>
                        ) : null}

                        {styleId === 'celeste' ? (
                            <div className="invitation-intro-celeste absolute inset-0">
                                <span className="invitation-intro-celeste-sky" />
                                <span className="invitation-intro-celeste-stars" />
                                <span className="invitation-intro-celeste-constellation" />
                                <span className="invitation-intro-celeste-veil" />
                            </div>
                        ) : null}

                        {styleId === 'gilded' ? (
                            <div className="invitation-intro-gilded absolute inset-0">
                                <span className="invitation-intro-gilded-plate" />
                                <span className="invitation-intro-gilded-corner invitation-intro-gilded-corner--tl" />
                                <span className="invitation-intro-gilded-corner invitation-intro-gilded-corner--tr" />
                                <span className="invitation-intro-gilded-corner invitation-intro-gilded-corner--bl" />
                                <span className="invitation-intro-gilded-corner invitation-intro-gilded-corner--br" />
                                <span className="invitation-intro-gilded-rule invitation-intro-gilded-rule--h" />
                                <span className="invitation-intro-gilded-rule invitation-intro-gilded-rule--v" />
                            </div>
                        ) : null}

                        {styleId === 'silk' ? (
                            <div className="invitation-intro-silk absolute inset-0">
                                <div className="invitation-intro-silk-panel invitation-intro-silk-panel--top" />
                                <div className="invitation-intro-silk-panel invitation-intro-silk-panel--bottom" />
                                <span className="invitation-intro-silk-fold" />
                            </div>
                        ) : null}

                        {styleId === 'vault' ? (
                            <div className="invitation-intro-vault absolute inset-0">
                                <div className="invitation-intro-vault-cover invitation-intro-vault-cover--left" />
                                <div className="invitation-intro-vault-cover invitation-intro-vault-cover--right" />
                                <span className="invitation-intro-vault-spine" />
                                <span className="invitation-intro-vault-stitch" />
                            </div>
                        ) : null}
                    </div>

                    <div
                        className={cn(
                            'invitation-intro-panel relative z-10 flex h-full flex-col items-center text-center',
                            'justify-center',
                            isSpecialtyFx
                                ? compact
                                    ? 'px-2'
                                    : 'px-6'
                                : pad,
                            isTemple && !compact && !opening && 'cursor-pointer',
                            (isLilac ||
                                isSaree ||
                                isFarman ||
                                isPeacock ||
                                isRoyal ||
                                isSilkseal ||
                                isProposal ||
                                isPrism ||
                                isBeachgold ||
                                isBeachdawn ||
                                isOlive ||
                                isGarnet ||
                                isIvory ||
                                isCalendar) &&
                                !compact &&
                                'invitation-intro-panel--lilac',
                            opening && 'invitation-intro-panel--opening',
                        )}
                        onClick={isTemple && !compact ? open : undefined}
                    >
                        <IntroCoverCopy content={content} compact={compact} styleId={styleId} />
                        <IntroCta
                            styleId={styleId}
                            initials={content.initials}
                            opening={opening}
                            onOpen={open}
                            compact={compact}
                            openCta={content.openCta}
                            openHint={content.openHint}
                        />
                        {!compact && !isSpecialtyFx ? (
                            <p className="invitation-intro-hint mt-4 text-[10px] tracking-[0.16em]">
                                {content.openHint || 'tap to open the invitation'}
                            </p>
                        ) : null}
                    </div>
                </>
            )}
        </div>
    );
}

/**
 * Wraps children and gates them behind the intro until opened.
 * Remembers open state per `sessionKey` for the current page lifetime.
 */
export function InvitationIntroGate({
    content,
    style = DEFAULT_INTRO_STYLE,
    sessionKey,
    enabled = true,
    showPreparing = true,
    autoOpen = false,
    preparingMs,
    autoOpenMs,
    persistSession = true,
    fullscreen = false,
    onOpened: onOpenedProp,
    children,
    className,
}: {
    content: InvitationIntroContent;
    style?: IntroStyleId | string | null;
    sessionKey: string;
    enabled?: boolean;
    showPreparing?: boolean;
    autoOpen?: boolean;
    preparingMs?: number;
    autoOpenMs?: number;
    /** When false (editor style picker), never write sessionStorage. */
    persistSession?: boolean;
    /** Public View site — fixed full-viewport intro overlay. */
    fullscreen?: boolean;
    /** Fires once when the seal finishes opening (music reveal, analytics, …). */
    onOpened?: () => void;
    children: ReactNode;
    className?: string;
}) {
    const styleId = resolveIntroStyleId(style);

    function sessionAlreadyOpened(): boolean {
        if (!persistSession || typeof window === 'undefined') {
            return false;
        }
        try {
            return window.sessionStorage.getItem(`invite-intro:${sessionKey}`) === '1';
        } catch {
            return false;
        }
    }

    const [siteReady, setSiteReady] = useState(() => {
        if (!enabled) {
            return true;
        }
        // Always mount the event under the intro (held zoomed) — never wait for mid-open.
        return true;
    });
    const [showIntro, setShowIntro] = useState(() => {
        if (!enabled) {
            return false;
        }
        if (!persistSession) {
            return true;
        }
        return !sessionAlreadyOpened();
    });
    /** Entire intro: event sits zoomed-in underneath. */
    const [holdSiteReveal, setHoldSiteReveal] = useState(() => enabled && (persistSession ? !sessionAlreadyOpened() : true));
    /** Intro done: smooth zoom-out — not on session restore. */
    const [playSiteReveal, setPlaySiteReveal] = useState(false);

    useEffect(() => {
        if (showIntro) {
            window.dispatchEvent(new CustomEvent('invite-intro-started'));
        }
    }, [showIntro]);

    useEffect(() => {
        if (!enabled) {
            setSiteReady(true);
            setShowIntro(false);
            setHoldSiteReveal(false);
            setPlaySiteReveal(false);
            return;
        }
        if (!persistSession) {
            setSiteReady(true);
            setShowIntro(true);
            setHoldSiteReveal(true);
            setPlaySiteReveal(false);
            return;
        }
        const done = sessionAlreadyOpened();
        setSiteReady(true);
        setShowIntro(!done);
        setHoldSiteReveal(!done);
        setPlaySiteReveal(false);
    }, [enabled, sessionKey, persistSession, styleId]);

    function persistOpened(): void {
        if (!persistSession) {
            return;
        }
        try {
            window.sessionStorage.setItem(`invite-intro:${sessionKey}`, '1');
        } catch {
            // ignore quota / private mode
        }
    }

    /** Specialty mid-open: keep hold (site already zoomed from intro start). */
    function handleReveal(): void {
        setSiteReady(true);
        if (!playSiteReveal) {
            setHoldSiteReveal(true);
        }
    }

    /** Live fullscreen: zoom out under the last intro frame. Editor frame: just swap overlay. */
    function handleOpened(): void {
        window.dispatchEvent(new CustomEvent('invite-intro-opened'));
        setSiteReady(true);
        setHoldSiteReveal(false);
        if (!fullscreen) {
            setPlaySiteReveal(false);
            setShowIntro(false);
            persistOpened();
            onOpenedProp?.();
            return;
        }
        setPlaySiteReveal(true);
        // Drop overlay after zoom class is committed so the settle starts under the last intro frame.
        requestAnimationFrame(() => {
            setShowIntro(false);
            persistOpened();
            onOpenedProp?.();
        });
    }

    function handleSiteRevealEnd(event: { target: EventTarget | null; currentTarget: EventTarget; animationName: string }): void {
        if (event.target !== event.currentTarget) {
            return;
        }
        if (!event.animationName.includes('invite-site-reveal')) {
            return;
        }
        setPlaySiteReveal(false);
    }

    const framedIntroActive = !fullscreen && showIntro;
    /** Cinematic hold/zoom only on live fullscreen — framed editor stays 1:1 like desktop canvas. */
    const holdingSite = fullscreen && siteReady && holdSiteReveal && !playSiteReveal;
    const revealingSite = fullscreen && siteReady && playSiteReveal;
    /** Keep a real box while intro/zoom run — never jump to `contents` mid-transition. */
    const sitePinned = fullscreen && (showIntro || holdSiteReveal || playSiteReveal);

    return (
        <div
            className={cn(
                'relative',
                fullscreen ? 'min-h-0' : 'min-h-0 h-full flex-1',
                (framedIntroActive || holdingSite || revealingSite) && 'overflow-x-clip',
                framedIntroActive && 'overflow-hidden',
                className,
            )}
        >
            {/*
              Live: event is mounted + zoomed under the intro for the whole open.
              Editor frame: site stays unscaled in normal flow; intro overlays absolutely.
            */}
            <div
                className={cn(
                    fullscreen &&
                        siteReady &&
                        sitePinned &&
                        cn(
                            'fixed inset-0 z-[40] min-h-svh overflow-x-clip overflow-y-auto',
                            showIntro ? 'pointer-events-none' : 'pointer-events-auto',
                        ),
                    fullscreen && siteReady && !sitePinned && 'contents',
                    fullscreen && !siteReady && 'pointer-events-none absolute inset-0 overflow-hidden opacity-0',
                    !fullscreen && 'flex h-full min-h-0 flex-col',
                    holdingSite && 'invite-site-reveal-hold',
                    revealingSite && 'invite-site-reveal',
                )}
                onAnimationEnd={playSiteReveal ? handleSiteRevealEnd : undefined}
                aria-hidden={fullscreen && showIntro ? true : undefined}
            >
                {children}
            </div>
            {showIntro ? (
                <InvitationIntro
                    key={`${styleId}:${sessionKey}`}
                    content={content}
                    style={styleId}
                    showPreparing={showPreparing}
                    preparingMs={preparingMs}
                    autoOpen={autoOpen}
                    autoOpenMs={autoOpenMs}
                    fullscreen={fullscreen}
                    onReveal={
                        styleId === 'temple' ||
                        styleId === 'lilac' ||
                        styleId === 'saree' ||
                        styleId === 'farman' ||
                        styleId === 'peacock' ||
                        styleId === 'royal' ||
                        styleId === 'silkseal' ||
                        styleId === 'proposal' ||
                        styleId === 'prism' ||
                        styleId === 'beachgold' ||
                        styleId === 'beachdawn' ||
                        styleId === 'olive' ||
                        styleId === 'garnet' ||
                        styleId === 'ivory' ||
                        styleId === 'calendar'
                            ? handleReveal
                            : undefined
                    }
                    onOpened={handleOpened}
                />
            ) : null}
        </div>
    );
}
