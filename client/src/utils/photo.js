// A stored photo key ("abc.jpg") -> the address the backend serves it at
export const photoSrc = (url) => (!url ? null : url.startsWith('/api') ? url : `/api/photo/${url}`);

const MONTH = new Intl.DateTimeFormat('en-AU', { month: 'short', year: 'numeric' });
const monthOf = (date) => MONTH.format(new Date(`${date}T00:00:00`));

// spottings -> "Mar 2026" or "Mar 2026 – May 2026"
export function dateRange(spottings) {
    const dates = spottings.map(s => s.spotDate).filter(Boolean).sort();
    if (!dates.length) return '';
    const first = monthOf(dates[0]), last = monthOf(dates[dates.length - 1]);
    return first === last ? first : `${first} – ${last}`;
}
