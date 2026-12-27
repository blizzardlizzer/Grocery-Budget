import type { PriceEntry } from './prices'

/** A date as YYYY-MM-DD in the user's time zone; toISOString() would give the UTC date. */
export function isoDate(date = new Date()): string {
  return date.toLocaleDateString('en-CA')
}

/** `month` is YYYY-MM. */
export function spentInMonth(entries: PriceEntry[], month: string): number {
  return entries
    .filter((e) => e.date.startsWith(month))
    .reduce((total, e) => total + (e.purchase?.paidCents ?? 0), 0)
}

export const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`

/** "2026-12-27" as "Dec 27, 2026". Built from parts so the day never shifts with time zone. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
