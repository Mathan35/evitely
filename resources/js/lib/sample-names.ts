/** Sample couple shown on sites and cards before the host types their own names. */
export const INDIAN_SAMPLE_COUPLE = { bride: 'Ananya', groom: 'Arjun' } as const;
export const INTERNATIONAL_SAMPLE_COUPLE = { bride: 'Emma', groom: 'Alexander' } as const;

const SAMPLE_COUPLES: ReadonlyArray<readonly [string, string]> = [
    ['Ananya', 'Arjun'],
    ['Sophia', 'Daniel'],
    ['Emma', 'Alexander'],
];

/** Empty or India uses Indian sample names. Any other country uses the international pair. */
export function prefersIndianSampleNames(country?: string | null): boolean {
    const value = (country ?? '').trim().toLowerCase();

    if (value === '') {
        return true;
    }

    return value === 'in' || value === 'ind' || value === 'india' || value === 'bharat' || value.includes('india');
}

export function sampleCoupleForCountry(country?: string | null): { bride: string; groom: string } {
    return prefersIndianSampleNames(country) ? { ...INDIAN_SAMPLE_COUPLE } : { ...INTERNATIONAL_SAMPLE_COUPLE };
}

/** Swap only an untouched sample couple. A name the host typed is left alone. */
export function localizeSampleCouple(
    bride: string,
    groom: string,
    country?: string | null,
): { bride: string; groom: string } {
    const next = sampleCoupleForCountry(country);
    const brideName = bride.trim();
    const groomName = groom.trim();
    const untouched = SAMPLE_COUPLES.some(([sampleBride, sampleGroom]) => brideName === sampleBride && groomName === sampleGroom);

    if (untouched) {
        return next;
    }

    return { bride, groom };
}
