import { Head, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import { StudioSurface, StudioTitle } from '@/components/studio/studio-surface';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Customer = {
    id: number;
    name: string;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
    archived: boolean;
    events_count: number;
};

export default function BusinessCustomers({
    customers,
    filters,
    create_event = false,
}: {
    customers: Customer[];
    filters: { q: string };
    create_event?: boolean;
}) {
    const form = useForm({
        name: '',
        email: '',
        phone: '',
        notes: '',
        create_event: create_event,
    });

    function search(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const q = data.get('q');
        router.get(
            '/business/customers',
            { q: typeof q === 'string' ? q : '' },
            { preserveState: true },
        );
    }

    return (
        <>
            <Head title="Customers" />
            <StudioSurface>
                <StudioTitle>Customers</StudioTitle>
                <p className="mt-2 max-w-xl text-sm text-zinc-500">
                    Customers are client records. They do not get an Invidora
                    login. You own and operate every event.
                </p>
                {create_event ? (
                    <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-950">
                        Choose or add a customer, then continue creating the
                        invitation.
                    </p>
                ) : null}

                <form onSubmit={search} className="mt-5 flex gap-2">
                    <Input
                        name="q"
                        defaultValue={filters.q}
                        placeholder="Search customers"
                        className="max-w-sm"
                    />
                    <Button type="submit" variant="outline">
                        Search
                    </Button>
                </form>

                <form
                    className="mt-6 grid gap-3 rounded-3xl border border-zinc-950/8 bg-white/80 p-4 sm:grid-cols-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post('/business/customers');
                    }}
                >
                    <Input
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        placeholder="Customer name"
                        required
                    />
                    <Input
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        placeholder="Email"
                    />
                    <Input
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                        placeholder="Phone"
                    />
                    <Input
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder="Notes"
                    />
                    <Button type="submit" className="sm:col-span-2">
                        {create_event
                            ? 'Save customer and create invitation'
                            : 'Add customer'}
                    </Button>
                </form>

                <div className="mt-6 space-y-3">
                    {customers.map((customer) => (
                        <article
                            key={customer.id}
                            className="rounded-3xl border border-zinc-950/8 bg-white/80 p-4"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="font-medium">
                                        {customer.name}
                                    </h2>
                                    <p className="text-sm text-zinc-500">
                                        {[customer.email, customer.phone]
                                            .filter(Boolean)
                                            .join(' · ') ||
                                            'No contact details'}
                                    </p>
                                    <p className="mt-1 text-xs text-zinc-400">
                                        {customer.events_count} events
                                        {customer.archived ? ' · archived' : ''}
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {!customer.archived ? (
                                        <Button
                                            type="button"
                                            onClick={() =>
                                                router.visit(
                                                    `/events?create=1&business_customer_id=${customer.id}`,
                                                )
                                            }
                                        >
                                            Create invitation
                                        </Button>
                                    ) : null}
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            router.post(
                                                `/business/customers/${customer.id}/archive`,
                                            )
                                        }
                                    >
                                        Archive
                                    </Button>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            </StudioSurface>
        </>
    );
}
