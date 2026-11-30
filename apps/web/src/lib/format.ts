// Dates and times as people here write them. Browsers know little about the
// Uzbek locale ("2026 M11 29"), so Uzbek is formatted by hand.

const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];
const UZ_DAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
const pad = (n: number) => String(n).padStart(2, '0');

export type DateStyle = 'long' | 'short' | 'datetime' | 'time';

export function formatDate(value: string | Date, locale: string, style: DateStyle = 'short'): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';

  if (locale === 'uz') {
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const numeric = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
    if (style === 'long') return `${d.getFullYear()}-yil ${d.getDate()}-${UZ_MONTHS[d.getMonth()]}, ${UZ_DAYS[d.getDay()]}`;
    if (style === 'time') return time;
    if (style === 'datetime') return `${numeric} ${time}`;
    return numeric;
  }

  if (style === 'long') return d.toLocaleDateString(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  if (style === 'time') return d.toLocaleTimeString(locale, { timeStyle: 'short' });
  if (style === 'datetime') return d.toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' });
  return d.toLocaleDateString(locale, { dateStyle: 'short' });
}
