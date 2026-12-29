import { Head } from '@inertiajs/react';
import { AdminCard, AdminPageHeader, AdminTable } from '@/components/admin/admin-ui';

type Check = {
    ip: string | null;
    remote_addr: string | null;
    forwarded_for: string | null;
    file_country: string | null;
    used_country: string | null;
    source: string;
    choice: string;
    region: string;
    language: string | null;
    enabled: boolean;
    file_updated_at: string | null;
};

export default function VisitorCountryIndex({ check }: { check: Check }) {
    const rows: Array<[string, string]> = [
        ['Detection', check.enabled ? 'On' : 'Off (GEOIP_ENABLED=false)'],
        ['Country file', check.file_updated_at ? `Updated ${check.file_updated_at}` : 'Missing: run php artisan geoip:update'],
        ['Your IP address', check.ip ?? '—'],
        ['Country for that IP', check.file_country?.toUpperCase() ?? 'Unknown'],
        ['Country the site is using', check.used_country?.toUpperCase() ?? 'Unknown'],
        ['Decided by', check.source],
        ['Region picked in the footer', check.choice],
        ['Version shown', check.region === 'in' ? 'India' : 'International'],
        ['Browser language', check.language ?? '—'],
        ['Server connection (REMOTE_ADDR)', check.remote_addr ?? '—'],
        ['X-Forwarded-For', check.forwarded_for ?? '—'],
    ];

    return (
        <>
            <Head title="Visitor country" />
            <AdminPageHeader
                title="Visitor country"
                description="What the site detects for your own connection. Your IP address must match the one your phone or VPN reports, or every visitor will be given the CDN’s country."
            />
            <AdminCard title="This visit">
                <AdminTable
                    headers={['Check', 'Result']}
                    rows={rows.map(([label, value]) => [
                        label,
                        <span key={label} className="font-mono text-[12px] break-all">
                            {value}
                        </span>,
                    ])}
                />
            </AdminCard>
        </>
    );
}
