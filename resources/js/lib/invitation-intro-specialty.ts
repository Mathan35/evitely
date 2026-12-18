import type { IntroStyleId } from '@/lib/invitation-intro-styles';

/** Specialty intros own cover typography + interactive open inside their FX layer. */
export const SPECIALTY_INTRO_STYLE_IDS = [
    'orbit',
    'polaroid',
    'inkdrop',
    'petals',
    'candles',
    'tickets',
    'stars',
    'lake',
    'pallu',
    'film',
    'lilac',
    'saree',
    'farman',
    'peacock',
    'royal',
    'silkseal',
    'proposal',
    'prism',
    'beachgold',
    'beachdawn',
    'olive',
    'garnet',
    'ivory',
] as const satisfies readonly IntroStyleId[];

export type SpecialtyIntroStyleId = (typeof SPECIALTY_INTRO_STYLE_IDS)[number];

export function isSpecialtyIntroStyle(styleId: string): styleId is SpecialtyIntroStyleId {
    return (SPECIALTY_INTRO_STYLE_IDS as readonly string[]).includes(styleId);
}

/** Temple uses mid-open reveal; specialty FX + temple peek the live site early. */
export function introSupportsMidReveal(styleId: string): boolean {
    return styleId === 'temple' || isSpecialtyIntroStyle(styleId);
}
