export type SiteContact = { email: string | null; phone: string | null };

/** Machine-readable contact links (mailto: / tel:) for footers. */
export function ContactLines({ contact, className = '' }: { contact?: SiteContact; className?: string }) {
    if (!contact || (!contact.email && !contact.phone)) {
        return null;
    }

    return (
        <address className={`mt-3 space-y-1 text-sm not-italic ${className}`}>
            {contact.email ? (
                <p>
                    <a href={`mailto:${contact.email}`} className="hover:underline">
                        {contact.email}
                    </a>
                </p>
            ) : null}
            {contact.phone ? (
                <p>
                    <a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`} className="hover:underline">
                        {contact.phone}
                    </a>
                </p>
            ) : null}
        </address>
    );
}
