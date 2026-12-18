import type { InvitationIntroContent } from '@/components/invitation/invitation-intro';

export function cinematicMonogram(initials?: string | null): string {
    const compact = (initials || '').replace(/\s+/g, '').trim();
    if (!compact) {
        return '·';
    }
    if (compact.includes('&')) {
        return compact.replace(/&/g, ' & ');
    }
    if (compact.length === 2) {
        return `${compact[0]} & ${compact[1]}`;
    }
    return compact;
}

export function cinematicHosts(content: InvitationIntroContent): string {
    return (content.hostsLine || '').trim() || cinematicMonogram(content.initials);
}

export function cinematicDate(content: InvitationIntroContent): string {
    return (content.dateLongLine || content.dateLine || '').trim();
}

export function cinematicReducedMotion(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
