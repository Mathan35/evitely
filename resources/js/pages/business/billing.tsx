import { Head, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { StudioSurface, StudioTitle } from '@/components/studio/studio-surface';
import { Button } from '@/components/ui/button';
import {
    startRazorpayCheckout,
    type RazorpayCheckoutOptions,
} from '@/lib/razorpay-checkout';

type Pack = {
    id: string;
    name: string;
    price_label: string;
    publishes?: number;
    live_days?: number;
    credits?: number;
};
type EventRow = {
    id: number;
    title: string;
    billing?: string | null;
    ends_at?: string | null;
    live: boolean;
    paused: boolean;
};

export default function BusinessBilling({
    profile,
    wallet,
    publish_slots,
    bulk_packs,
    credit_packs,
    grants,
    allocations,
    events,
}: {
    profile: {
        status?: string | null;
        plan_key?: string | null;
        approved?: boolean;
    };
    wallet: number;
    publish_slots: number;
    bulk_packs: Pack[];
    credit_packs: Pack[];
    grants: {
        id: number;
        code: string;
        label: string;
        status: string;
        grant_type: string;
    }[];
    allocations: { event_id: number; allocated: number; remaining: number }[];
    events: EventRow[];
}) {
    const [busy, setBusy] = useState(false);

    async function buyBulk(sku: string) {
        setBusy(true);
        try {
            const response = await fetch('/business/billing/bulk', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') ?? '',
                },
                body: JSON.stringify({ sku }),
            });
            const payload = await response.json();
            if (payload.local) {
                router.reload();
                return;
            }
            if (payload.checkout) {
                await startRazorpayCheckout({
                    orderUrl: '/business/billing/bulk',
                    orderBody: { sku },
                    preloadedCheckout:
                        payload.checkout as RazorpayCheckoutOptions,
                    onPaid: () => router.reload(),
                });
            }
        } finally {
            setBusy(false);
        }
    }

    function allocate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        router.post('/business/billing/allocate', {
            event_id: Number(data.get('event_id')),
            amount: Number(data.get('amount')),
        });
    }

    return (
        <>
            <Head title="Business billing" />
            <StudioSurface>
                <StudioTitle>Business billing</StudioTitle>
                <p className="mt-2 text-sm text-zinc-500">
                    {profile.approved
                        ? `${profile.plan_key} · ${publish_slots} publishes left · ${wallet} wallet credits`
                        : 'Checkout opens after this business is approved and a plan is assigned.'}
                </p>

                <section className="mt-6 grid gap-3 sm:grid-cols-3">
                    {bulk_packs.map((pack) => (
                        <article
                            key={pack.id}
                            className="rounded-3xl border border-zinc-950/8 bg-white/80 p-4"
                        >
                            <h2 className="font-medium">{pack.name}</h2>
                            <p className="mt-1 text-sm text-zinc-500">
                                {pack.publishes} publishes · {pack.live_days}{' '}
                                live days
                            </p>
                            <p className="mt-3 text-lg">{pack.price_label}</p>
                            <Button
                                className="mt-3"
                                disabled={!profile.approved || busy}
                                onClick={() => buyBulk(pack.id)}
                            >
                                Buy bulk pack
                            </Button>
                        </article>
                    ))}
                </section>

                <section className="mt-8">
                    <h2 className="font-medium">Credit packs</h2>
                    <p className="mt-1 text-sm text-zinc-500">
                        Buy credits from an event billing page. They land in
                        this wallet after the usual activation delay.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        {credit_packs.map((pack) => (
                            <div
                                key={pack.id}
                                className="rounded-2xl bg-zinc-50 px-4 py-3 text-sm"
                            >
                                {pack.name} · {pack.price_label}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mt-8 rounded-3xl border border-zinc-950/8 bg-white/80 p-4">
                    <h2 className="font-medium">
                        Allocate credits to a live event
                    </h2>
                    <form
                        onSubmit={allocate}
                        className="mt-3 flex flex-wrap gap-2"
                    >
                        <select
                            name="event_id"
                            className="h-10 rounded-full border px-3 text-sm"
                            required
                        >
                            <option value="">Published event</option>
                            {events
                                .filter((event) => event.live)
                                .map((event) => (
                                    <option key={event.id} value={event.id}>
                                        {event.title}
                                    </option>
                                ))}
                        </select>
                        <input
                            name="amount"
                            type="number"
                            min={1}
                            className="h-10 w-28 rounded-full border px-3 text-sm"
                            required
                        />
                        <Button type="submit">Allocate</Button>
                    </form>
                    <ul className="mt-4 space-y-2 text-sm">
                        {allocations.map((row) => (
                            <li
                                key={row.event_id}
                                className="flex items-center justify-between gap-3"
                            >
                                <span>
                                    Event {row.event_id}: {row.remaining} of{' '}
                                    {row.allocated} left
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.post(
                                            '/business/billing/reclaim',
                                            { event_id: row.event_id },
                                        )
                                    }
                                >
                                    Reclaim unused
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-8">
                    <h2 className="font-medium">Coupon grants</h2>
                    <ul className="mt-3 space-y-2 text-sm">
                        {grants.map((grant) => (
                            <li key={grant.id}>
                                {grant.code} · {grant.label} · {grant.status}
                            </li>
                        ))}
                    </ul>
                </section>
            </StudioSurface>
        </>
    );
}
