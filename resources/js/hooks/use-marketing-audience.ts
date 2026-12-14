import { usePage } from '@inertiajs/react';
import { INTERNATIONAL_SAMPLE_COUPLE, INDIAN_SAMPLE_COUPLE } from '@/lib/sample-names';
import { WEDDING_SAMPLE, WEDDING_SAMPLE_INTL } from '@/components/marketing/site-previews/wedding-site-themes';

export type MarketingAudience = {
    region: 'in' | 'intl' | string;
    country?: string | null;
    prefers_indian: boolean;
    couple: { bride: string; groom: string };
    featured_wedding_styles: string[];
    source?: string;
};

const FALLBACK: MarketingAudience = {
    region: 'in',
    country: null,
    prefers_indian: true,
    couple: { ...INDIAN_SAMPLE_COUPLE },
    featured_wedding_styles: ['glasshouse', 'eucalyptus', 'black-tie', 'estate', 'golden-hour', 'fairytale'],
    source: 'default',
};

export function useMarketingAudience(): MarketingAudience {
    const page = usePage<{ marketingAudience?: MarketingAudience }>();

    return page.props.marketingAudience ?? FALLBACK;
}

/** Sample couple names for wedding marketing previews. */
export function weddingSampleForAudience(audience?: Pick<MarketingAudience, 'prefers_indian' | 'couple'> | null) {
    if (!audience) {
        return { ...WEDDING_SAMPLE };
    }

    if (!audience.prefers_indian) {
        return {
            ...WEDDING_SAMPLE_INTL,
            bride: audience.couple?.bride || WEDDING_SAMPLE_INTL.bride,
            groom: audience.couple?.groom || WEDDING_SAMPLE_INTL.groom,
        };
    }

    return {
        ...WEDDING_SAMPLE,
        bride: audience.couple?.bride || INDIAN_SAMPLE_COUPLE.bride,
        groom: audience.couple?.groom || INDIAN_SAMPLE_COUPLE.groom,
    };
}
