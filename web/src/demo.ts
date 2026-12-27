import { isoDate } from './budget'
import type { PriceEntry, Unit } from './prices'

export const DEMO_BUDGET_CENTS = 40000

/** Made-up prices. Purchases always land in the current month so the budget has something to show. */
export function demoEntries(now = new Date()): PriceEntry[] {
  const daysAgo = (days: number) =>
    isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days))
  const thisMonth = (days: number) =>
    isoDate(new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - days)))

  const rows: [string, string, number, number, Unit, string, number?][] = [
    ['2% milk', 'Food Basics', 549, 4, 'L', thisMonth(2), 2],
    ['2% milk', 'Metro', 629, 4, 'L', daysAgo(20)],
    ['Eggs', 'Food Basics', 399, 12, 'each', thisMonth(2), 1],
    ['Eggs', 'Metro', 469, 12, 'each', daysAgo(12)],
    ['Bananas', 'Metro', 79, 1, 'lb', thisMonth(6), 2.4],
    ['Bananas', 'Food Basics', 69, 1, 'lb', daysAgo(9)],
    ['Chicken breast', 'Metro', 1699, 1, 'kg', thisMonth(6), 1.2],
    ['Chicken breast', 'Food Basics', 1499, 1, 'kg', daysAgo(16)],
    ['Cheddar cheese', 'Food Basics', 649, 400, 'g', thisMonth(12), 1],
    ['Coffee', 'Metro', 2199, 930, 'g', thisMonth(12), 1],
  ]

  return rows.map(([product, store, priceCents, size, unit, date, quantity], index) => ({
    id: `demo-${index}`,
    product,
    store,
    priceCents,
    size,
    unit,
    date,
    ...(quantity && {
      purchase: { quantity, paidCents: Math.round(priceCents * quantity) },
    }),
  }))
}
