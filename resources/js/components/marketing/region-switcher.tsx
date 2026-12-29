import { router } from '@inertiajs/react';
import { useId, useState } from 'react';
import { useMarketingAudience } from '@/hooks/use-marketing-audience';
import { cn } from '@/lib/utils';

const OPTIONS = [
    { value: 'auto', label: 'Automatic' },
    { value: 'in', label: 'India (₹)' },
    { value: 'intl', label: 'International (about $)' },
] as const;

/**
 * Drop offline copies of marketing pages, which hold the other region's text.
 * Guest invitations and static files stay available offline.
 */
async function clearSavedPages(): Promise<void> {
    if (!('caches' in window)) {
        return;
    }

    for (const name of await caches.keys()) {
        const cache = await caches.open(name);

        for (const request of await cache.keys()) {
            const { pathname } = new URL(request.url);
            const keep = /^\/(invite|i|build|images|icons|fonts|storage)\//.test(pathname) || /\.[a-z0-9]+$/i.test(pathname);

            if (!keep) {
                await cache.delete(request);
            }
        }

        // The service worker falls back to the homepage when offline.
        if (name.startsWith('invidora-shell')) {
            await cache.add('/').catch(() => undefined);
        }
    }
}

/** Lets a visitor pick the India or International version. Marketing pages only. */
export function RegionSwitcher({ className, selectClassName }: { className?: string; selectClassName?: string }) {
    const audience = useMarketingAudience();
    const id = useId();
    const [saving, setSaving] = useState(false);

    function change(value: string): void {
        setSaving(true);
        router.post(
            '/region',
            { audience: value },
            {
                preserveScroll: true,
                onSuccess: () => {
                    // Pages prefetched before the switch still hold the old version.
                    router.flushAll();
                    void clearSavedPages().catch(() => undefined);
                },
                onFinish: () => setSaving(false),
            },
        );
    }

    return (
        <div className={cn('flex items-center justify-between gap-3', className)}>
            <label htmlFor={id} className="text-sm font-medium">
                Region
            </label>
            <select
                id={id}
                value={audience.choice ?? 'auto'}
                disabled={saving}
                aria-busy={saving || undefined}
                onChange={(event) => change(event.target.value)}
                className={cn('h-10 max-w-[13rem] rounded-xl border px-3 text-sm disabled:opacity-60', selectClassName)}
            >
                {OPTIONS.map((option) => (
                    <option key={option.value} value={option.value} className="bg-white text-zinc-950">
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}
