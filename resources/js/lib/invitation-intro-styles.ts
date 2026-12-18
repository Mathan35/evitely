export const INTRO_STYLE_IDS = [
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
    'peacock',
    'gatefold',
    'royal',
    'silkseal',
    'proposal',
    'prism',
    'beachgold',
    'beachdawn',
    'lumen',
    'farman',
    'olive',
    'garnet',
    'ivory',
    'temple',
    'lilac',
    'saree',
    'velvet',
    'orchid',
    'noir',
    'atelier',
    'celeste',
    'gilded',
    'silk',
    'vault',
] as const;

export type IntroStyleId = (typeof INTRO_STYLE_IDS)[number];

export type IntroStyleOption = {
    id: IntroStyleId;
    label: string;
    description: string;
};

/** Premium invitation open experiences — newest cinematic designs first. */
export const INTRO_STYLE_OPTIONS: IntroStyleOption[] = [
    {
        id: 'orbit',
        label: 'First Dance Orbit',
        description: 'Monogram orbits in champagne light, then a cinematic dolly into the live site',
    },
    {
        id: 'polaroid',
        label: 'Polaroid Stack',
        description: 'Memory frames cascade and fan open into a full-bleed celebration reveal',
    },
    {
        id: 'inkdrop',
        label: 'Ink Drop Editorial',
        description: 'A single ink bloom expands across linen as names write, then the page washes clear',
    },
    {
        id: 'petals',
        label: 'Rain of Petals',
        description: 'A monsoon of petals parts into a clear sky, then the celebration opens',
    },
    {
        id: 'candles',
        label: 'Candle Corridor',
        description: 'A lanterned candle walk recedes into gold, then the corridor opens onto the site',
    },
    {
        id: 'tickets',
        label: 'Journey Tickets',
        description: 'Two boarding passes stamp, then tear apart along the perforation',
    },
    {
        id: 'stars',
        label: 'Constellation Map',
        description: 'Star-lines draw a heart map of the couple, then the sky dives into the site',
    },
    {
        id: 'lake',
        label: 'Mirror Lake',
        description: 'Names rest on still water, ripples bloom, and the reflection rises away',
    },
    {
        id: 'pallu',
        label: 'Saree Pallu Sweep',
        description: 'A gold-zari silk pallu sweeps the frame, then lifts to reveal the celebration',
    },
    {
        id: 'film',
        label: 'Film Leader Countdown',
        description: 'A 16mm leader counts 3–2–1, then the frame cuts onto the live site',
    },
    {
        id: 'peacock',
        label: 'Peacock Courtyard',
        description: 'Emerald carved doors swing open around a peacock crest and rose-copper seal',
    },
    {
        id: 'gatefold',
        label: 'Gatefold seal',
        description: 'Blush paper doors part from a wax seal',
    },
    {
        id: 'royal',
        label: 'Crimson Velvet Curtain',
        description: 'Deep velvet drapes and a gold wax seal part onto your celebration',
    },
    {
        id: 'silkseal',
        label: 'Royal Silk Envelope',
        description: 'Molten gold wax seal breaks as a silk envelope unfolds and lifts your card',
    },
    {
        id: 'proposal',
        label: 'Kovalam Proposal',
        description: 'Golden-hour Kovalam shore with a cinematic ring proposal and frosted invitation plaque',
    },
    {
        id: 'prism',
        label: 'Kinetic Prism',
        description: 'Diagonal emerald shutters part around a spinning compass seal',
    },
    {
        id: 'beachgold',
        label: 'Golden Hour Shore',
        description: 'Golden-hour shoreline swells around a coastal monogram crest',
    },
    {
        id: 'beachdawn',
        label: 'Moonlit Sunrise',
        description: 'A moonlit shore brightens into sunrise around a coastal monogram crest',
    },
    {
        id: 'lumen',
        label: 'Lumen halo',
        description: 'Champagne light rings bloom into the site',
    },
    {
        id: 'farman',
        label: 'Royal Farman Scroll',
        description: 'Maroon cover, gold sealed scroll unrolls into a temple wedding reveal',
    },
    {
        id: 'olive',
        label: 'Olive Garden Seal',
        description: 'Sage linen stationery with a gold invitation seal that peels open onto your event page',
    },
    {
        id: 'garnet',
        label: 'Garnet Rose Envelope',
        description: 'Burgundy petal flaps and wax seal open onto your event page',
    },
    {
        id: 'ivory',
        label: 'Ivory Leaf Seal',
        description: 'Cream V-flap with bronze leaf wax seal lifts open onto your event page',
    },
    {
        id: 'temple',
        label: 'Royal Temple Doors',
        description: 'Carved palace doors swing open into a sunlit temple courtyard',
    },
    {
        id: 'lilac',
        label: 'Lilac Seal Envelope',
        description: 'Lavender envelope, gold foil, wax seal opens to a cream card',
    },
    {
        id: 'saree',
        label: 'Lotus Seal',
        description: 'Gold lotus seal opens a cream card into an event-aware celebration reveal',
    },
    {
        id: 'velvet',
        label: 'Velvet casket',
        description: 'Midnight lids lift like a jewelry box',
    },
    {
        id: 'orchid',
        label: 'Orchid vine',
        description: 'Botanical frames draw aside softly',
    },
    {
        id: 'noir',
        label: 'Noir iris',
        description: 'Black-tie shutter opens on champagne gold',
    },
    {
        id: 'atelier',
        label: 'Atelier card',
        description: 'Letterpress card lifts from linen paper',
    },
    {
        id: 'celeste',
        label: 'Celeste night',
        description: 'Starfield veil clears into the invitation',
    },
    {
        id: 'gilded',
        label: 'Gilded deco',
        description: 'Art Deco gold geometry retracts outward',
    },
    {
        id: 'silk',
        label: 'Silk screens',
        description: 'Horizontal silk panels glide apart',
    },
    {
        id: 'vault',
        label: 'Vault folio',
        description: 'Leather portfolio opens from a center clasp',
    },
];

export const DEFAULT_INTRO_STYLE: IntroStyleId = 'gatefold';

export function resolveIntroStyleId(raw?: string | null): IntroStyleId {
    const value = (raw || '').trim().toLowerCase();
    if ((INTRO_STYLE_IDS as readonly string[]).includes(value)) {
        return value as IntroStyleId;
    }
    return DEFAULT_INTRO_STYLE;
}

export function introStyleLabel(id?: string | null): string {
    const resolved = resolveIntroStyleId(id);
    return INTRO_STYLE_OPTIONS.find((option) => option.id === resolved)?.label ?? 'Gatefold seal';
}
