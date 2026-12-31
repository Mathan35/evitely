import { Link, usePage } from '@inertiajs/react';

type BusinessProps = {
    status?: string;
    approved?: boolean;
    rejection_reason?: string | null;
    business_name?: string;
} | null;

export function BusinessStatusBanner() {
    const { business } = usePage<{ business?: BusinessProps }>().props;
    if (!business || business.approved) {
        return null;
    }

    const message =
        business.status === 'rejected'
            ? `This business application was rejected${business.rejection_reason ? `: ${business.rejection_reason}` : '.'}`
            : business.status === 'suspended'
              ? 'This business account is suspended. Drafts stay available. Publishing, checkout, and sends are paused.'
              : 'Waiting for Invidora approval. You can draft invitations now. Publishing and checkout open after a plan is assigned.';

    return (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
                <p>{message}</p>
                {business.status === 'rejected' ? (
                    <Link href="/dashboard" className="font-medium underline">
                        Update and resubmit
                    </Link>
                ) : null}
            </div>
        </div>
    );
}
