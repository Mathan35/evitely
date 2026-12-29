import { usePage } from '@inertiajs/react';
import { useCallback, useMemo } from 'react';
import { WEDDING_SAMPLE } from '@/components/marketing/site-previews/wedding-site-themes';
import { approxUsd } from '@/lib/price-hint';

export type SampleDate = { date: string; long: string; short: string; weekday: string };

export type MarketingAudience = {
    region: 'in' | 'intl' | string;
    country?: string | null;
    prefers_indian: boolean;
    couple: { bride: string; groom: string };
    featured_wedding_styles: string[];
    source?: string;
    /** What the visitor picked in the footer: auto, in or intl. */
    choice?: string;
    people?: Record<string, string>;
    parents?: string;
    guests?: string[];
    sample_dates?: { default: SampleDate; corporate: SampleDate };
    /** Rupees per dollar when a dollar estimate should be shown, otherwise null. */
    fx_inr_per_usd?: number | null;
    /** Phone prefix to prefill, or '' when we do not know it. */
    phone_code?: string;
};

const FALLBACK: MarketingAudience = {
    region: 'in',
    country: null,
    prefers_indian: true,
    couple: { bride: WEDDING_SAMPLE.bride, groom: WEDDING_SAMPLE.groom },
    featured_wedding_styles: ['glasshouse', 'eucalyptus', 'black-tie', 'estate', 'golden-hour', 'fairytale'],
    source: 'default',
};

export function useMarketingAudience(): MarketingAudience {
    const page = usePage<{ marketingAudience?: MarketingAudience }>();

    return page.props.marketingAudience ?? FALLBACK;
}

/** Turns a rupee amount in paise into "about $1.10" for visitors outside India, otherwise null. */
export function usePriceHint(): (paise: number, currency?: string) => string | null {
    const rate = useMarketingAudience().fx_inr_per_usd ?? null;

    return useCallback(
        (paise: number, currency = 'inr') => (currency.toLowerCase() === 'inr' ? approxUsd(paise, rate) : null),
        [rate],
    );
}

type SampleBase = { eventLine: string; date: string; dateLabel: string; dateShort: string };

function withSampleDate<T extends SampleBase>(base: T, day: SampleDate | undefined): T {
    if (!day) {
        return base;
    }

    return {
        ...base,
        eventLine: `${base.eventLine.split(' · ')[0]} · ${day.short}`,
        date: day.date,
        dateLabel: day.long,
        dateShort: `${day.weekday} · ${day.short}`,
    };
}

/** Sample couple and date for wedding previews. A host's own site gets blanks, never sample people. */
export function weddingSampleForAudience(audience: MarketingAudience, isRealEvent = false) {
    const base: { [K in keyof typeof WEDDING_SAMPLE]: string } = { ...WEDDING_SAMPLE };

    if (isRealEvent) {
        return { ...base, bride: '', groom: '', eventLine: '', date: '', dateLabel: '', dateShort: '' };
    }

    return withSampleDate(
        { ...base, bride: audience.couple.bride, groom: audience.couple.groom },
        audience.sample_dates?.default,
    );
}

export type OccasionSampleSlug =
    | 'birthday'
    | 'corporate'
    | 'baby-shower'
    | 'party'
    | 'graduation'
    | 'bridal-shower'
    | 'housewarming'
    | 'custom';

/** Wording for a host's own site where the sample would state something the host never said. */
const NEUTRAL_TEXT: Partial<Record<OccasionSampleSlug, Record<string, string>>> = {
    birthday: { ageLine: 'Birthday Celebration' },
    corporate: { eventName: 'Corporate Event' },
    graduation: {
        eventName: 'Graduation',
        message: 'Join us to celebrate the walk, the cap, and the people who made this hour possible.',
    },
    'bridal-shower': {
        message: 'Join us for brunch, flowers, and a morning with the people who love the bride before the wedding day.',
    },
    custom: { eventName: 'Celebration' },
};

type Widen<T> = { [K in keyof T]: string };

/**
 * Sample text for an occasion preview, matched to the visitor's region.
 * Pass `isRealEvent` for a host's own site: names and dates are then blank
 * so guests never see a sample person.
 */
export function useOccasionSample<T extends SampleBase>(
    slug: OccasionSampleSlug,
    source: Readonly<T>,
    isRealEvent = false,
): Widen<T> {
    const audience = useMarketingAudience();

    return useMemo(() => {
        const base = { ...source } as Widen<T> & SampleBase & Record<string, string>;
        const nameKey = slug === 'corporate' ? 'company' : 'name';

        if (isRealEvent) {
            return {
                ...base,
                ...NEUTRAL_TEXT[slug],
                [nameKey]: '',
                eventLine: '',
                date: '',
                dateLabel: '',
                dateShort: '',
            };
        }

        const name = audience.people?.[slug] ?? base[nameKey];
        const dated = withSampleDate(
            base,
            slug === 'corporate' ? audience.sample_dates?.corporate : audience.sample_dates?.default,
        );

        return {
            ...dated,
            [nameKey]: name,
            message: base.message.replaceAll(base[nameKey], name),
            ...(slug === 'graduation' ? { eventName: `Class of ${dated.date.slice(0, 4)}` } : {}),
        };
    }, [audience, isRealEvent, slug, source]);
}
