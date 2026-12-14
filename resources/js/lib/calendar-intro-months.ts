export type CalendarMonthModel = {
    key: string;
    year: number;
    month: number; // 0–11
    label: string;
    weeks: Array<Array<number | null>>;
};

const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
] as const;

/** Normalize free-form date strings to YYYY-MM-DD when possible. */
export function normalizeEventDateIso(raw?: string | null): string | null {
    const value = (raw || '').trim();
    if (!value) {
        return null;
    }

    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
        return `${iso[1]}-${iso[2]}-${iso[3]}`;
    }

    const dotted = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dotted) {
        const dd = dotted[1].padStart(2, '0');
        const mm = dotted[2].padStart(2, '0');
        return `${dotted[3]}-${mm}-${dd}`;
    }

    const parsed = new Date(value.includes('T') ? value : `${value}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function parseEventDate(raw?: string | null): Date | null {
    const iso = normalizeEventDateIso(raw);
    if (!iso) {
        return null;
    }
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, m - 1, d, 12, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
}

function buildWeeks(year: number, month: number): Array<Array<number | null>> {
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = first.getDay(); // 0 Sun
    const cells: Array<number | null> = [];

    for (let i = 0; i < startWeekday; i += 1) {
        cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
        cells.push(day);
    }
    while (cells.length % 7 !== 0) {
        cells.push(null);
    }

    const weeks: Array<Array<number | null>> = [];
    for (let i = 0; i < cells.length; i += 7) {
        weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
}

/**
 * Ordered month wheel from a cinematic start month through the event month.
 * Prefer "now" when the event is still ahead; otherwise January of the event year.
 * Guarantees at least 3 months of scroll weight when possible.
 */
export function buildCalendarMonthWheel(eventDate: Date, now = new Date()): CalendarMonthModel[] {
    const targetYear = eventDate.getFullYear();
    const targetMonth = eventDate.getMonth();

    let startYear = targetYear;
    let startMonth = 0;

    const nowStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const eventStart = new Date(targetYear, targetMonth, 1);

    if (nowStart.getTime() <= eventStart.getTime()) {
        startYear = now.getFullYear();
        startMonth = now.getMonth();
    }

    // Keep the wheel on/before the event month.
    if (startYear > targetYear || (startYear === targetYear && startMonth > targetMonth)) {
        startYear = targetYear;
        startMonth = 0;
    }

    const months: CalendarMonthModel[] = [];
    let y = startYear;
    let m = startMonth;

    while (y < targetYear || (y === targetYear && m <= targetMonth)) {
        months.push({
            key: `${y}-${m}`,
            year: y,
            month: m,
            label: `${MONTH_NAMES[m]} ${y}`,
            weeks: buildWeeks(y, m),
        });
        m += 1;
        if (m > 11) {
            m = 0;
            y += 1;
        }
        // Safety for pathological ranges
        if (months.length > 24) {
            break;
        }
    }

    // Prepend prior months so short ranges still feel like a cinematic drum scroll.
    while (months.length < 5) {
        const first = months[0];
        let py = first?.year ?? targetYear;
        let pm = (first?.month ?? targetMonth) - 1;
        if (pm < 0) {
            pm = 11;
            py -= 1;
        }
        months.unshift({
            key: `${py}-${pm}`,
            year: py,
            month: pm,
            label: `${MONTH_NAMES[pm]} ${py}`,
            weeks: buildWeeks(py, pm),
        });
    }

    return months;
}

export function monthLabelShort(month: number): string {
    return MONTH_NAMES[month]?.slice(0, 3).toUpperCase() ?? '';
}
