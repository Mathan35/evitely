import { Head, Link, router, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import {
    AdminCard,
    AdminPageHeader,
    AdminTable,
} from '@/components/admin/admin-ui';
import {
    AdminPagination,
    type Paginator,
    shortDate,
} from '@/components/admin/pagination';

type Row = {
    id: number;
    business_name: string;
    owner?: string | null;
    email?: string | null;
    status: string;
    plan_key?: string | null;
    created_at?: string | null;
};

export default function BusinessesIndex({
    businesses,
    filters,
    plans,
}: {
    businesses: Paginator<Row>;
    filters: { q: string; status: string };
    plans: Record<string, { name: string }>;
}) {
    const form = useForm({
        name: '',
        email: '',
        business_name: '',
        contact_phone: '',
        plan_key: Object.keys(plans)[0] ?? 'business_starter',
        approve: true,
        send_login: true,
    });

    function search(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const q = data.get('q');
        const status = data.get('status');
        router.get(
            '/admin/businesses',
            {
                q: typeof q === 'string' ? q : '',
                status: typeof status === 'string' ? status : '',
            },
            { preserveState: true },
        );
    }

    return (
        <>
            <Head title="Businesses" />
            <AdminPageHeader
                title="Businesses"
                description="Approve studios, assign plans, and create accounts that set a password from a shared link."
            />
            <form onSubmit={search} className="mb-4 flex flex-wrap gap-2">
                <input
                    name="q"
                    defaultValue={filters.q}
                    placeholder="Search"
                    className="h-10 rounded-lg border px-3 text-sm"
                />
                <select
                    name="status"
                    defaultValue={filters.status}
                    className="h-10 rounded-lg border px-3 text-sm"
                >
                    <option value="">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="suspended">Suspended</option>
                </select>
                <button
                    type="submit"
                    className="h-10 rounded-lg bg-zinc-900 px-3 text-sm text-white"
                >
                    Filter
                </button>
            </form>

            <AdminCard className="mb-6 p-4">
                <h2 className="mb-3 text-sm font-semibold">Create business</h2>
                <form
                    className="grid gap-2 md:grid-cols-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post('/admin/businesses', {
                            preserveScroll: true,
                            onSuccess: () => {
                                form.reset('name', 'email', 'business_name', 'contact_phone');
                            },
                        });
                    }}
                >
                    <input
                        className="h-10 rounded-lg border px-3 text-sm"
                        placeholder="Owner name"
                        name="name"
                        type="text"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        required
                    />
                    <input
                        className="h-10 rounded-lg border px-3 text-sm"
                        placeholder="Email"
                        name="email"
                        type="email"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        required
                    />
                    <input
                        className="h-10 rounded-lg border px-3 text-sm"
                        placeholder="Business name"
                        name="business_name"
                        type="text"
                        value={form.data.business_name}
                        onChange={(e) =>
                            form.setData('business_name', e.target.value)
                        }
                        required
                    />
                    <input
                        className="h-10 rounded-lg border px-3 text-sm"
                        placeholder="Phone"
                        name="contact_phone"
                        type="tel"
                        value={form.data.contact_phone}
                        onChange={(e) =>
                            form.setData('contact_phone', e.target.value)
                        }
                    />
                    <select
                        className="h-10 rounded-lg border px-3 text-sm"
                        name="plan_key"
                        value={form.data.plan_key}
                        onChange={(e) =>
                            form.setData('plan_key', e.target.value)
                        }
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
                        disabled={form.processing}
                    >
                        {form.processing ? 'Creating...' : 'Create business'}
                    </button>
                    <label className="flex items-center gap-2.5 text-sm text-zinc-700 md:col-span-3">
                        <input
                            type="checkbox"
                            name="send_login"
                            className="size-4 rounded border-zinc-300"
                            checked={form.data.send_login}
                            onChange={(e) =>
                                form.setData('send_login', e.target.checked)
                            }
                        />
                        Send login to the business owner
                    </label>
                    {Object.keys(form.errors).length > 0 ? (
                        <ul className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-900 md:col-span-3">
                            {Object.entries(form.errors).map(([key, message]) => (
                                <li key={key}>{message}</li>
                            ))}
                        </ul>
                    ) : null}
                </form>
            </AdminCard>

            <AdminTable
                headers={['Business', 'Owner', 'Status', 'Plan', 'Created']}
                rows={businesses.data.map((row) => [
                    <Link
                        key={row.id}
                        href={`/admin/businesses/${row.id}`}
                        className="font-medium"
                    >
                        {row.business_name}
                    </Link>,
                    `${row.owner ?? ''} · ${row.email ?? ''}`,
                    row.status,
                    row.plan_key ?? '—',
                    shortDate(row.created_at),
                ])}
            />
            <AdminPagination paginator={businesses} />
        </>
    );
}
