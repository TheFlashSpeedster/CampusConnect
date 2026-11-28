/**
 * Date and Time utilities for CampusConnect
 * Stores timestamps in UTC ISO 8601 strings, formats for Asia/Kolkata (UTC+5:30)
 */
export function parseDate(isoString) {
    return new Date(isoString);
}
export function toIsoString(date) {
    return new Date(date).toISOString();
}
/**
 * Checks whether two time intervals [start1, end1) and [start2, end2) overlap.
 * Both times can span across midnight or multi-day intervals.
 */
export function hasTimeOverlap(start1, end1, start2, end2) {
    const s1 = new Date(start1).getTime();
    const e1 = new Date(end1).getTime();
    const s2 = new Date(start2).getTime();
    const e2 = new Date(end2).getTime();
    return s1 < e2 && s2 < e1;
}
/**
 * Formats ISO date to Asia/Kolkata readable string
 */
export function formatToKolkata(isoString, options) {
    const d = new Date(isoString);
    const defaultOptions = {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    };
    return new Intl.DateTimeFormat('en-IN', options || defaultOptions).format(d);
}
/**
 * Generates an URL-friendly slug
 */
export function slugify(text) {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-')
        .slice(0, 80);
}
