import { Head, router, usePage } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import { AdminCard, AdminPageHeader } from '@/components/admin/admin-ui';

type Props = {
    business: {
        id: number;
        business_name: string;
        contact_phone?: string | null;
        status: string;
        plan_key?: string | null;
        included_publishes: number;
        included_live_days: number;
        rejection_reason?: string | null;
        owner?: string | null;
        email?: string | null;
        wallet: number;
        publish_slots: number;
    };
    customers: {
        id: number;
        name: string;
        events_count: number;
        archived: boolean;
    }[];
    events: {
        id: number;
        title: string;
        status: string;
        billing?: string | null;
        ends_at?: string | null;
    }[];
    plans: Record<string, { name: string }>;
    set_password_url?: string | null;
};

export default function BusinessShow({
    business,
    customers,
    events,
    plans,
    set_password_url,
}: Props) {
    const flashUrl = usePage<{ flash?: { set_password_url?: string | null } }>()
        .props.flash?.set_password_url;
    const link = set_password_url || flashUrl || '';
    const [planKey, setPlanKey] = useState(
        business.plan_key || Object.keys(plans)[0] || 'business_starter',
    );
    const [copied, setCopied] = useState(false);

    function approve(event: FormEvent) {
        event.preventDefault();
        router.post(`/admin/businesses/${business.id}/approve`, {
            plan_key: planKey,
        });
    }

    return (
        <>
            <Head title={business.business_name} />
            <AdminPageHeader
                title={business.business_name}
                description={`${business.owner ?? ''} · ${business.email ?? ''} · ${business.status}`}
            />

            {link ? (
                <AdminCard className="mb-4 p-4">
                    <p className="text-sm font-medium">Set-password link</p>
                    <p className="mt-2 text-xs break-all text-zinc-600">
                        {link}
                    </p>
                    <button
                        type="button"
                        className="mt-3 rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-white"
                        onClick={async () => {
                            await navigator.clipboard.writeText(link);
                            setCopied(true);
                        }}
                    >
                        {copied ? 'Copied' : 'Copy link'}
                    </button>
                </AdminCard>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-2">
                <AdminCard className="p-4">
                    <p className="text-sm">
                        Wallet {business.wallet} · publishes left{' '}
                        {business.publish_slots}
                    </p>
                    <form
                        onSubmit={approve}
                        className="mt-3 flex flex-wrap gap-2"
                    >
                        <select
                            value={planKey}
                            onChange={(e) => setPlanKey(e.target.value)}
                            className="h-10 rounded-lg border px-3 text-sm"
                        >
                            {Object.entries(plans).map(([key, plan]) => (
                                <option key={key} value={key}>
                                    {plan.name}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-zinc-900 px-3 text-sm text-white"
                        >
                            Approve / assign plan
                        </button>
                    </form>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button
                            type="button"
                            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-white"
                            onClick={() =>
                                router.post(
                                    `/admin/businesses/${business.id}/send-login`,
                                )
                            }
                        >
                            Send login
                        </button>
                        <button
                            type="button"
                            className="rounded-lg border px-3 py-1.5 text-sm"
                            onClick={() =>
                                router.post(
                                    `/admin/businesses/${business.id}/password-link`,
                                )
                            }
                        >
                            New set-password link
                        </button>
                        <button
                            type="button"
                            className="rounded-lg border px-3 py-1.5 text-sm"
                            onClick={() => {
                                const reason =
                                    window.prompt('Rejection reason');
                                if (reason) {
                                    router.post(
                                        `/admin/businesses/${business.id}/reject`,
                                        { reason },
                                    );
                                }
                            }}
                        >
                            Reject
                        </button>
                        <button
                            type="button"
                            className="rounded-lg border px-3 py-1.5 text-sm"
                            onClick={() =>
                                router.post(
                                    `/admin/businesses/${business.id}/suspend`,
                                )
                            }
                        >
                            Suspend
                        </button>
                    </div>
                    {business.rejection_reason ? (
                        <p className="mt-3 text-sm text-rose-700">
                            {business.rejection_reason}
                        </p>
                    ) : null}
                </AdminCard>

                <AdminCard className="p-4">
                    <h2 className="text-sm font-semibold">
                        Complimentary grant
                    </h2>
                    <form
                        className="mt-3 flex flex-wrap gap-2"
                        onSubmit={(event) => {
                            event.preventDefault();
                            const data = new FormData(event.currentTarget);
                            router.post(
                                `/admin/businesses/${business.id}/grant`,
                                {
                                    publishes:
                                        Number(data.get('publishes') || 0) ||
                                        null,
                                    live_days:
                                        Number(data.get('live_days') || 0) ||
                                        null,
                                    credits:
                                        Number(data.get('credits') || 0) ||
                                        null,
                                },
                            );
                        }}
                    >
                        <input
                            name="publishes"
                            type="number"
                            min={1}
                            placeholder="Publishes"
                            className="h-10 w-28 rounded-lg border px-3 text-sm"
                        />
                        <input
                            name="live_days"
                            type="number"
                            min={1}
                            max={180}
                            placeholder="Live days"
                            className="h-10 w-28 rounded-lg border px-3 text-sm"
                        />
                        <input
                            name="credits"
                            type="number"
                            min={1}
                            placeholder="Credits"
                            className="h-10 w-28 rounded-lg border px-3 text-sm"
                        />
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-zinc-900 px-3 text-sm text-white"
                        >
                            Grant
                        </button>
                    </form>
                </AdminCard>
            </div>

            <AdminCard className="mt-4 p-4">
                <h2 className="text-sm font-semibold">Customers</h2>
                <ul className="mt-2 space-y-1 text-sm">
                    {customers.map((customer) => (
                        <li key={customer.id}>
                            {customer.name} · {customer.events_count} events
                            {customer.archived ? ' · archived' : ''}
                        </li>
                    ))}
                </ul>
            </AdminCard>

            <AdminCard className="mt-4 p-4">
                <h2 className="text-sm font-semibold">Events</h2>
                <ul className="mt-2 space-y-1 text-sm">
                    {events.map((event) => (
                        <li key={event.id}>
                            {event.title} · {event.status} ·{' '}
                            {event.billing ?? '—'}
                            {event.ends_at ? ` · ends ${event.ends_at}` : ''}
                        </li>
                    ))}
                </ul>
            </AdminCard>
        </>
    );
}
