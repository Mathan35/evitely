/**
 * Pictures with names drawn into them, and the region the original file suits.
 * Other regions have a copy of the same size with an `-in` or `-intl` suffix.
 */
const ORIGINAL_REGION: Record<string, 'in' | 'intl' | 'neither'> = {
    '/images/wedding/hero-phones.jpg': 'intl',
    '/images/wedding/hero-envelopes.jpg': 'intl',
    '/images/home/occasions/all-phones.jpg': 'intl',
    '/images/home/occasions/all-envelopes.jpg': 'intl',
    '/images/home/occasions/birthday-phones.jpg': 'intl',
    '/images/home/occasions/birthday-envelopes.jpg': 'intl',
    '/images/home/occasions/baby-envelopes.jpg': 'neither',
    '/images/home/occasions/graduation-phones.jpg': 'in',
    '/images/home/occasions/bridal-phones.jpg': 'in',
    '/images/home/occasions/bridal-envelopes.jpg': 'in',
    '/images/home/occasions/housewarming-phones.jpg': 'in',
};

export function regionalImage(src: string, indian: boolean): string {
    const original = ORIGINAL_REGION[src];
    const wanted = indian ? 'in' : 'intl';

    return original === undefined || original === wanted ? src : src.replace(/\.jpg$/, `-${wanted}.jpg`);
}
