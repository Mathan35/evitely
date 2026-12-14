export type WeddingHeroMode = 'countdown' | 'schedule' | 'title' | 'rsvp';

export const WEDDING_SAMPLE = {
    kicker: 'Together with their Families',
    groom: 'Arjun',
    bride: 'Ananya',
    message: 'Together with our families, we invite you to celebrate the beginning of our forever.',
    eventLine: 'Reception · 12 September 2026',
    date: '2026-09-12',
    dateLabel: 'Saturday, 12 September 2026',
    dateShort: 'Reception · 12 September 2026',
} as const;

export const WEDDING_SAMPLE_INTL = {
    kicker: 'Together with their Families',
    groom: 'Alexander',
    bride: 'Emma',
    message: 'Together with our families, we invite you to celebrate the beginning of our forever.',
    eventLine: 'Reception · 8 August 2026',
    date: '2026-08-08',
    dateLabel: 'Saturday, 8 August 2026',
    dateShort: 'Reception · 8 August 2026',
} as const;

export function weddingHeroSrc(styleKey: string, device: 'mobile' | 'desktop'): string {
    const file = device === 'desktop' ? `${styleKey}-hero-desktop.jpg` : `${styleKey}-hero-mobile.jpg`;

    return `/images/gallery/previews/wedding/${file}?v=18`;
}

/** Mixed Indian + Western order (matches GalleryMarketplace). */
export const WEDDING_STYLE_KEYS = [
    'glasshouse',
    'estate',
    'eucalyptus',
    'golden-hour',
    'black-tie',
    'fairytale',
    'tropical',
    'monochrome',
    'vintage-botanical',
    'foliage',
    'industrial',
    'castle',
    'harvest',
    'celestial',
    'vineyard',
    'deco',
    'rose-gold',
    'secret-garden',
    'cathedral',
    'wonderland',
] as const;

const GALLERY_MOMENTS = [
    { title: 'Ceremony light', note: 'The hour before vows' },
    { title: 'The aisle', note: 'Where the day begins' },
    { title: 'In bloom', note: 'Details we will keep' },
    { title: 'Golden hour', note: 'Soft light, slow time' },
    { title: 'Reception glow', note: 'Tables waiting for you' },
    { title: 'After dusk', note: 'Lanterns and night air' },
    { title: 'A quiet view', note: 'The place we chose' },
    { title: 'Forever', note: 'A frame from the weekend' },
] as const;

export type WeddingGalleryPhoto = {
    src: string;
    title: string;
    note: string;
    span: 'hero' | 'tall' | 'wide' | 'square';
};

export function weddingGalleryPhotos(styleKey: string): WeddingGalleryPhoto[] {
    const start = Math.max(0, WEDDING_STYLE_KEYS.indexOf(styleKey as (typeof WEDDING_STYLE_KEYS)[number]));
    const spans: WeddingGalleryPhoto['span'][] = ['hero', 'tall', 'square', 'square', 'wide', 'tall', 'square', 'wide'];

    return GALLERY_MOMENTS.map((moment, index) => {
        const key = WEDDING_STYLE_KEYS[(start + index) % WEDDING_STYLE_KEYS.length];
        const portrait = spans[index] === 'tall';

        return {
            src: weddingHeroSrc(key, portrait ? 'mobile' : 'desktop'),
            title: moment.title,
            note: moment.note,
            span: spans[index],
        };
    });
}

export type WeddingSiteTheme = {
    bg: string;
    surface: string;
    ink: string;
    accent: string;
    muted: string;
    buttonInk: string;
    overlay: string;
    coupleOpacity: string;
    coupleBlend: 'soft-light' | 'multiply' | 'overlay';
    hero: WeddingHeroMode;
    button: 'rounded-md' | 'rounded-full';
    outline?: boolean;
    bride: string;
    groom: string;
    venue: string;
    city: string;
    ceremony: string;
    reception: string;
    date: string;
    dateLabel: string;
    dateShort: string;
    schedule: { time: string; title: string }[];
};

const themes: Record<string, WeddingSiteTheme> = {
    glasshouse: {
        bg: '#e8f0e2',
        surface: '#dce6d6',
        ink: '#2c332c',
        accent: '#d4b483',
        muted: '#6b7568',
        buttonInk: '#2f382f',
        overlay: 'from-[#e8f0e2]/55 via-[#e8f0e2]/40 to-[#e8f0e2]/80',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'countdown',
        button: 'rounded-md',
        bride: 'Sophia',
        groom: 'Daniel',
        venue: 'The Glasshouse',
        city: 'Hudson Valley',
        ceremony: 'The Glass Pavilion',
        reception: 'The Orangery',
        date: '2026-12-12',
        dateLabel: 'Saturday, 12 December 2026',
        dateShort: 'Saturday · 12 December 2026',
        schedule: [
            { time: '4:00 PM', title: 'Ceremony' },
            { time: '7:00 PM', title: 'Dinner' },
            { time: '9:30 PM', title: 'Dancing' },
        ],
    },
    eucalyptus: {
        bg: '#f8f0e3',
        surface: '#f0e6d4',
        ink: '#2f3d2c',
        accent: '#3d5340',
        muted: '#6b7568',
        buttonInk: '#f4efe4',
        overlay: 'from-[#f4efe4]/70 via-[#f4efe4]/45 to-[#f4efe4]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'schedule',
        button: 'rounded-full',
        bride: 'Maya',
        groom: 'Jordan',
        venue: 'Willow Grove',
        city: 'Sonoma',
        ceremony: 'Olive Courtyard',
        reception: 'Barn Loft',
        date: '2026-06-20',
        dateLabel: 'Saturday, 20 June 2026',
        dateShort: 'Saturday · 20 June 2026',
        schedule: [
            { time: '4:00 PM', title: 'Ceremony' },
            { time: '6:00 PM', title: 'Cocktails' },
            { time: '8:00 PM', title: 'Reception' },
        ],
    },
    'black-tie': {
        bg: '#e8eef6',
        surface: '#d9e3f0',
        ink: '#0b1c3a',
        accent: '#d4b483',
        muted: '#5c6570',
        buttonInk: '#0b1c3a',
        overlay: 'from-[#e8eef6]/60 via-[#e8eef6]/45 to-[#e8eef6]/85',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'title',
        button: 'rounded-md',
        outline: true,
        bride: 'Isabelle',
        groom: 'Alexander',
        venue: 'Grand Estate Ballroom',
        city: 'Chicago',
        ceremony: 'The Grand Hall',
        reception: 'Gold Room',
        date: '2026-01-15',
        dateLabel: 'Thursday, 15 January 2026',
        dateShort: '01 · 15 · 26',
        schedule: [
            { time: '6:00 PM', title: 'Cocktails' },
            { time: '7:00 PM', title: 'Dinner' },
            { time: '9:00 PM', title: 'Dancing' },
        ],
    },
    tropical: {
        bg: '#e7f4f4',
        surface: '#d5ecec',
        ink: '#1f4d4f',
        accent: '#2a9d8f',
        muted: '#5e8888',
        buttonInk: '#ffffff',
        overlay: 'from-[#7ec8c9]/35 via-[#f7c9b8]/25 to-[#e8f6f6]/80',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'title',
        button: 'rounded-md',
        bride: 'Luna',
        groom: 'Mateo',
        venue: 'Paloma Beach Club',
        city: 'Maui',
        ceremony: 'Ocean Lawn',
        reception: 'Lanai Pavilion',
        date: '2026-04-15',
        dateLabel: 'Wednesday, 15 April 2026',
        dateShort: '04 · 15 · 26',
        schedule: [
            { time: '4:00 PM', title: 'Ceremony' },
            { time: '5:30 PM', title: 'Sunset toasts' },
            { time: '7:00 PM', title: 'Reception' },
        ],
    },
    'vintage-botanical': {
        bg: '#fbf2eb',
        surface: '#f3e6dc',
        ink: '#3b2f24',
        accent: '#8a5a44',
        muted: '#7a6a5a',
        buttonInk: '#f7f1e6',
        overlay: 'from-[#f7f1e6]/65 via-[#f7f1e6]/40 to-[#f7f1e6]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'schedule',
        button: 'rounded-full',
        bride: 'Clara',
        groom: 'Edmund',
        venue: 'Fernwood Conservatory',
        city: 'Bath',
        ceremony: 'Rose Walk',
        reception: 'Pressed-flower Hall',
        date: '2026-05-09',
        dateLabel: 'Saturday, 9 May 2026',
        dateShort: 'Saturday · 9 May 2026',
        schedule: [
            { time: '3:00 PM', title: 'Garden vows' },
            { time: '5:00 PM', title: 'Tea' },
            { time: '7:00 PM', title: 'Supper' },
        ],
    },
    estate: {
        bg: '#faf3e9',
        surface: '#f2e9da',
        ink: '#2b241c',
        accent: '#6d5a45',
        muted: '#8a7d6e',
        buttonInk: '#f3eee6',
        overlay: 'from-[#f3eee6]/60 via-[#f3eee6]/40 to-[#f3eee6]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'title',
        button: 'rounded-md',
        bride: 'Eleanor',
        groom: 'James',
        venue: 'Hartwell Estate',
        city: 'Cotswolds',
        ceremony: 'Chapel Lawn',
        reception: 'Long Gallery',
        date: '2026-08-08',
        dateLabel: 'Saturday, 8 August 2026',
        dateShort: 'Saturday · 8 August 2026',
        schedule: [
            { time: '2:00 PM', title: 'Ceremony' },
            { time: '4:00 PM', title: 'Portraits' },
            { time: '6:30 PM', title: 'Dinner' },
        ],
    },
    monochrome: {
        bg: '#fcf9f6',
        surface: '#f4ede7',
        ink: '#111111',
        accent: '#111111',
        muted: '#6b6b6b',
        buttonInk: '#fafafa',
        overlay: 'from-[#fafafa]/70 via-[#fafafa]/50 to-[#fafafa]/90',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'rsvp',
        button: 'rounded-md',
        outline: true,
        bride: 'Avery',
        groom: 'Quinn',
        venue: 'Studio Twelve',
        city: 'New York',
        ceremony: 'White Room',
        reception: 'West Loft',
        date: '2026-10-12',
        dateLabel: 'Saturday, 12 October 2026',
        dateShort: 'Saturday, October 12th',
        schedule: [
            { time: '5:00 PM', title: 'Ceremony' },
            { time: '6:00 PM', title: 'Cocktails' },
            { time: '8:00 PM', title: 'Dinner' },
        ],
    },
    'golden-hour': {
        bg: '#f6e6d8',
        surface: '#edd9c8',
        ink: '#3b2414',
        accent: '#c4853a',
        muted: '#8a6b52',
        buttonInk: '#3b2414',
        overlay: 'from-[#f6e6d8]/50 via-[#f0d0b8]/25 to-[#f6e6d8]/80',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'countdown',
        button: 'rounded-md',
        bride: 'Amira',
        groom: 'Leo',
        venue: 'Westridge Overlook',
        city: 'Malibu',
        ceremony: 'Cliff Garden',
        reception: 'Sunset Terrace',
        date: '2026-09-19',
        dateLabel: 'Saturday, 19 September 2026',
        dateShort: 'Saturday · 19 September 2026',
        schedule: [
            { time: '5:00 PM', title: 'Ceremony' },
            { time: '6:30 PM', title: 'Golden hour' },
            { time: '8:00 PM', title: 'Dinner' },
        ],
    },
    foliage: {
        bg: '#e6f3ec',
        surface: '#d7e8df',
        ink: '#142028',
        accent: '#3f4f3a',
        muted: '#5e6b66',
        buttonInk: '#eef3f0',
        overlay: 'from-[#eef3f0]/65 via-[#eef3f0]/40 to-[#eef3f0]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'schedule',
        button: 'rounded-full',
        bride: 'Harper',
        groom: 'Noah',
        venue: 'Cedar Hollow',
        city: 'Vermont',
        ceremony: 'Pine Clearing',
        reception: 'Lodge Hall',
        date: '2026-09-26',
        dateLabel: 'Saturday, 26 September 2026',
        dateShort: 'Saturday · 26 September 2026',
        schedule: [
            { time: '3:30 PM', title: 'Ceremony' },
            { time: '5:00 PM', title: 'Forest walk' },
            { time: '7:00 PM', title: 'Reception' },
        ],
    },
    fairytale: {
        bg: '#e8f3ee',
        surface: '#d9e8e0',
        ink: '#3a2a2c',
        accent: '#8d4f5a',
        muted: '#9a7d80',
        buttonInk: '#fbf6f4',
        overlay: 'from-[#fbf6f4]/60 via-[#d7a3ab]/20 to-[#fbf6f4]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'title',
        button: 'rounded-full',
        bride: 'Elise',
        groom: 'Julian',
        venue: 'Moonveil Castle Gardens',
        city: 'Provence',
        ceremony: 'Ivy Court',
        reception: 'Candle Hall',
        date: '2026-06-06',
        dateLabel: 'Saturday, 6 June 2026',
        dateShort: 'Saturday · 6 June 2026',
        schedule: [
            { time: '4:00 PM', title: 'Ceremony' },
            { time: '6:00 PM', title: 'Masquerade hour' },
            { time: '8:00 PM', title: 'Feast' },
        ],
    },
    industrial: {
        bg: '#f3ebe4',
        surface: '#e8dfd6',
        ink: '#2a2420',
        accent: '#8a7a6a',
        muted: '#6e675f',
        buttonInk: '#f3ebe4',
        overlay: 'from-[#f3ebe4]/55 via-[#f3ebe4]/40 to-[#f3ebe4]/85',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'countdown',
        button: 'rounded-md',
        bride: 'Sage',
        groom: 'Rowan',
        venue: 'Foundry 19',
        city: 'Brooklyn',
        ceremony: 'Turbine Floor',
        reception: 'Mezzanine',
        date: '2026-11-07',
        dateLabel: 'Saturday, 7 November 2026',
        dateShort: 'Saturday · 7 November 2026',
        schedule: [
            { time: '5:00 PM', title: 'Ceremony' },
            { time: '6:30 PM', title: 'Open bar' },
            { time: '8:00 PM', title: 'Dinner' },
        ],
    },
    castle: {
        bg: '#f9f1e6',
        surface: '#f1e6d7',
        ink: '#2a1b1c',
        accent: '#d4b483',
        muted: '#7a6560',
        buttonInk: '#2a1b1c',
        overlay: 'from-[#f9f1e6]/55 via-[#f9f1e6]/40 to-[#f9f1e6]/85',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'countdown',
        button: 'rounded-md',
        bride: 'Victoria',
        groom: 'Henry',
        venue: 'Ashford Keep',
        city: 'Edinburgh',
        ceremony: 'Great Hall',
        reception: 'South Battlement',
        date: '2026-07-18',
        dateLabel: 'Saturday, 18 July 2026',
        dateShort: 'Saturday · 18 July 2026',
        schedule: [
            { time: '2:00 PM', title: 'Ceremony' },
            { time: '4:00 PM', title: 'Courtyard' },
            { time: '7:00 PM', title: 'Banquet' },
        ],
    },
    harvest: {
        bg: '#f6e8df',
        surface: '#edd9cc',
        ink: '#431407',
        accent: '#c2410c',
        muted: '#9a6b4a',
        buttonInk: '#fff7ed',
        overlay: 'from-[#fff7ed]/60 via-[#f3e4d0]/40 to-[#fff7ed]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'schedule',
        button: 'rounded-full',
        bride: 'Autumn',
        groom: 'Cole',
        venue: 'Red Maple Farm',
        city: 'Hudson Valley',
        ceremony: 'Orchard Aisle',
        reception: 'Cider Barn',
        date: '2026-10-10',
        dateLabel: 'Saturday, 10 October 2026',
        dateShort: 'Saturday · 10 October 2026',
        schedule: [
            { time: '3:00 PM', title: 'Ceremony' },
            { time: '5:00 PM', title: 'Harvest table' },
            { time: '8:00 PM', title: 'Bonfire' },
        ],
    },
    celestial: {
        bg: '#e6ecf6',
        surface: '#d7deec',
        ink: '#121528',
        accent: '#6d5bd0',
        muted: '#5a6478',
        buttonInk: '#e6ecf6',
        overlay: 'from-[#e6ecf6]/55 via-[#d7deec]/35 to-[#e6ecf6]/85',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'countdown',
        button: 'rounded-full',
        bride: 'Nova',
        groom: 'Orion',
        venue: 'Observatory House',
        city: 'Sedona',
        ceremony: 'Star Deck',
        reception: 'Night Garden',
        date: '2026-08-22',
        dateLabel: 'Saturday, 22 August 2026',
        dateShort: 'Saturday · 22 August 2026',
        schedule: [
            { time: '6:30 PM', title: 'Ceremony' },
            { time: '8:00 PM', title: 'Stargazing' },
            { time: '9:00 PM', title: 'Dinner' },
        ],
    },
    vineyard: {
        bg: '#f3eee4',
        surface: '#e8e0d2',
        ink: '#4a1c1c',
        accent: '#7f1d1d',
        muted: '#8a6a55',
        buttonInk: '#f8efe2',
        overlay: 'from-[#f8efe2]/65 via-[#f8efe2]/40 to-[#f8efe2]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'schedule',
        button: 'rounded-md',
        bride: 'Chiara',
        groom: 'Luca',
        venue: 'Villa Montepulciano',
        city: 'Tuscany',
        ceremony: 'Vine Terrace',
        reception: 'Cantina',
        date: '2026-09-05',
        dateLabel: 'Saturday, 5 September 2026',
        dateShort: 'Saturday · 5 September 2026',
        schedule: [
            { time: '4:30 PM', title: 'Ceremony' },
            { time: '6:00 PM', title: 'Aperitivo' },
            { time: '8:00 PM', title: 'Dinner' },
        ],
    },
    deco: {
        bg: '#f4eee8',
        surface: '#ebe3db',
        ink: '#1a1614',
        accent: '#b8954e',
        muted: '#6e6458',
        buttonInk: '#1a1614',
        overlay: 'from-[#f4eee8]/55 via-[#f4eee8]/40 to-[#f4eee8]/85',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'soft-light',
        hero: 'countdown',
        button: 'rounded-md',
        outline: true,
        bride: 'Vivian',
        groom: 'Max',
        venue: 'The Marlowe',
        city: 'Los Angeles',
        ceremony: 'Gilded Theater',
        reception: 'Jazz Lounge',
        date: '2026-03-14',
        dateLabel: 'Saturday, 14 March 2026',
        dateShort: 'Saturday · 14 March 2026',
        schedule: [
            { time: '5:00 PM', title: 'Ceremony' },
            { time: '6:30 PM', title: 'Champagne' },
            { time: '8:00 PM', title: 'Supper club' },
        ],
    },
    'rose-gold': {
        bg: '#fde9e4',
        surface: '#f5dcd5',
        ink: '#4a2c2e',
        accent: '#c08478',
        muted: '#9a7d80',
        buttonInk: '#fbf4f0',
        overlay: 'from-[#fbf4f0]/60 via-[#e8c4b8]/25 to-[#fbf4f0]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'title',
        button: 'rounded-full',
        bride: 'Rose',
        groom: 'Adrian',
        venue: 'Atelier Lumen',
        city: 'Paris',
        ceremony: 'Mirror Gallery',
        reception: 'Champagne Salon',
        date: '2026-05-23',
        dateLabel: 'Saturday, 23 May 2026',
        dateShort: 'Saturday · 23 May 2026',
        schedule: [
            { time: '4:00 PM', title: 'Ceremony' },
            { time: '6:00 PM', title: 'Portraits' },
            { time: '8:00 PM', title: 'Dinner' },
        ],
    },
    'secret-garden': {
        bg: '#e6f1ea',
        surface: '#d7e5dc',
        ink: '#1e3a4c',
        accent: '#6b8f71',
        muted: '#5e6b66',
        buttonInk: '#eef3f0',
        overlay: 'from-[#eef3f0]/65 via-[#eef3f0]/40 to-[#eef3f0]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'schedule',
        button: 'rounded-full',
        bride: 'Ivy',
        groom: 'Felix',
        venue: 'Hidden Hedge Maze',
        city: 'Kent',
        ceremony: 'Walled Garden',
        reception: 'Greenhouse',
        date: '2026-06-27',
        dateLabel: 'Saturday, 27 June 2026',
        dateShort: 'Saturday · 27 June 2026',
        schedule: [
            { time: '3:00 PM', title: 'Ceremony' },
            { time: '5:00 PM', title: 'Garden games' },
            { time: '7:30 PM', title: 'Dinner' },
        ],
    },
    cathedral: {
        bg: '#f8f1e5',
        surface: '#f0e6d6',
        ink: '#241c16',
        accent: '#c6a36a',
        muted: '#8a7d6e',
        buttonInk: '#241c16',
        overlay: 'from-[#f6f1e8]/65 via-[#f6f1e8]/40 to-[#f6f1e8]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'title',
        button: 'rounded-md',
        outline: true,
        bride: 'Grace',
        groom: 'Thomas',
        venue: 'St. Martin’s',
        city: 'Charleston',
        ceremony: 'Nave',
        reception: 'Parish House',
        date: '2026-04-25',
        dateLabel: 'Saturday, 25 April 2026',
        dateShort: 'Saturday · 25 April 2026',
        schedule: [
            { time: '2:00 PM', title: 'Ceremony' },
            { time: '4:00 PM', title: 'Receiving line' },
            { time: '6:00 PM', title: 'Reception' },
        ],
    },
    wonderland: {
        bg: '#efeef6',
        surface: '#e4e2ef',
        ink: '#3b2454',
        accent: '#7c3aed',
        muted: '#7a7168',
        buttonInk: '#f7f3ff',
        overlay: 'from-[#f7f3ff]/60 via-[#e9d5ff]/30 to-[#f7f3ff]/88',
        coupleOpacity: 'opacity-40',
        coupleBlend: 'multiply',
        hero: 'title',
        button: 'rounded-full',
        bride: 'Alice',
        groom: 'Theo',
        venue: 'The Looking Glass',
        city: 'Portland',
        ceremony: 'Tea Lawn',
        reception: 'Curiosity Hall',
        date: '2026-07-11',
        dateLabel: 'Saturday, 11 July 2026',
        dateShort: 'Saturday · 11 July 2026',
        schedule: [
            { time: '4:00 PM', title: 'Ceremony' },
            { time: '5:30 PM', title: 'Tea party' },
            { time: '8:00 PM', title: 'Dancing' },
        ],
    },
};

export function weddingSiteTheme(
    styleKey: string,
    sample: {
        bride: string;
        groom: string;
        date?: string;
        dateLabel?: string;
        dateShort?: string;
    } = WEDDING_SAMPLE,
): WeddingSiteTheme {
    const theme = themes[styleKey] ?? themes.glasshouse;

    // Western styles keep their own couple names when the visitor is international —
    // Indian marketing still uses the shared Ananya & Arjun sample pair.
    const useThemeCouple =
        sample.bride === WEDDING_SAMPLE_INTL.bride &&
        sample.groom === WEDDING_SAMPLE_INTL.groom &&
        Boolean(theme.bride && theme.groom);

    return {
        ...theme,
        bride: useThemeCouple ? theme.bride : sample.bride,
        groom: useThemeCouple ? theme.groom : sample.groom,
        date: sample.date ?? WEDDING_SAMPLE.date,
        dateLabel: sample.dateLabel ?? WEDDING_SAMPLE.dateLabel,
        dateShort: sample.dateShort ?? WEDDING_SAMPLE.dateShort,
    };
}

export type WeddingHeroAction = 'rsvp' | 'guests' | 'story' | 'venue' | 'itinerary' | 'map' | 'registry';

export type WeddingHeroHotspot = {
    left: number;
    top: number;
    width: number;
    height: number;
    label: string;
    action: WeddingHeroAction;
};

export function weddingHeroHotspots(styleKey: string): WeddingHeroHotspot[] {
    const map: Record<string, WeddingHeroHotspot[]> = {
        glasshouse: [
            { left: 6, top: 66, width: 88, height: 12, label: 'RSVP', action: 'rsvp' },
            { left: 6, top: 79, width: 88, height: 12, label: 'Guest List', action: 'guests' },
        ],
        eucalyptus: [{ left: 8, top: 81, width: 84, height: 11, label: 'Gift Registry', action: 'registry' }],
        'black-tie': [{ left: 11, top: 65, width: 78, height: 12, label: 'Guest Lists', action: 'guests' }],
        tropical: [{ left: 24, top: 62, width: 52, height: 9, label: 'View Story', action: 'story' }],
        'vintage-botanical': [
            { left: 26, top: 62, width: 48, height: 9, label: 'View Story', action: 'story' },
            { left: 28, top: 73, width: 44, height: 10, label: 'RSVP', action: 'rsvp' },
        ],
        estate: [
            { left: 4, top: 42, width: 92, height: 14, label: 'Find Look', action: 'story' },
            { left: 4, top: 57, width: 92, height: 14, label: 'Music', action: 'itinerary' },
            { left: 4, top: 73, width: 92, height: 14, label: 'Photo', action: 'venue' },
        ],
        monochrome: [
            { left: 24, top: 61, width: 52, height: 8, label: 'RSVP', action: 'rsvp' },
            { left: 26, top: 70, width: 50, height: 8, label: 'Yes', action: 'rsvp' },
            { left: 26, top: 78, width: 50, height: 8, label: 'No', action: 'rsvp' },
            { left: 26, top: 86, width: 50, height: 8, label: 'Maybe', action: 'rsvp' },
        ],
        'golden-hour': [{ left: 23, top: 36, width: 54, height: 9, label: 'Open Website', action: 'story' }],
        foliage: [{ left: 22, top: 62, width: 56, height: 10, label: 'Read More', action: 'story' }],
        fairytale: [{ left: 18, top: 73, width: 64, height: 10, label: 'Save the Date', action: 'rsvp' }],
        industrial: [
            { left: 10, top: 28, width: 80, height: 36, label: 'Map', action: 'map' },
            { left: 14, top: 86, width: 72, height: 10, label: 'Open Map', action: 'map' },
        ],
        castle: [{ left: 11, top: 67, width: 78, height: 12, label: 'Select Venue', action: 'venue' }],
        harvest: [{ left: 5, top: 48, width: 90, height: 50, label: 'Calendar', action: 'itinerary' }],
        celestial: [{ left: 24, top: 69, width: 52, height: 10, label: 'View Story', action: 'story' }],
        vineyard: [
            { left: 14, top: 32, width: 72, height: 34, label: 'Vineyard view', action: 'venue' },
            { left: 18, top: 68, width: 64, height: 22, label: 'Travel Dates', action: 'itinerary' },
        ],
        deco: [{ left: 14, top: 48, width: 72, height: 18, label: 'The Grand Plaza', action: 'venue' }],
        'rose-gold': [{ left: 10, top: 59, width: 80, height: 12, label: "We're Attending RSVP", action: 'rsvp' }],
        'secret-garden': [{ left: 20, top: 66, width: 60, height: 11, label: 'RSVP link', action: 'rsvp' }],
        cathedral: [
            { left: 12, top: 54, width: 76, height: 10, label: 'Traditional Ceremony', action: 'itinerary' },
            { left: 12, top: 64, width: 76, height: 10, label: 'Traditional Reception', action: 'venue' },
        ],
        wonderland: [{ left: 14, top: 76, width: 72, height: 12, label: 'RSVP Now', action: 'rsvp' }],
    };

    return map[styleKey] ?? [{ left: 12, top: 72, width: 76, height: 10, label: 'RSVP', action: 'rsvp' }];
}
