import { describe, expect, it } from 'vitest'
import { spentInMonth } from './budget'
import { demoEntries } from './demo'
import type { PriceEntry } from './prices'

function entry(date: string, paidCents?: number): PriceEntry {
  return {
    id: date,
    product: 'Eggs',
    store: 'Metro',
    priceCents: 400,
    size: 12,
    unit: 'each',
    date,
    ...(paidCents !== undefined && { purchase: { quantity: 1, paidCents } }),
  }
}

describe('spentInMonth', () => {
  it('counts what was paid this month, not seen prices or other months', () => {
    const entries = [
      entry('2026-12-01', 400),
      entry('2026-12-31', 250),
      entry('2026-12-15'),
      entry('2026-11-30', 999),
      entry('2025-12-01', 999),
    ]

    expect(spentInMonth(entries, '2026-12')).toBe(650)
  })
})

describe('demoEntries', () => {
  it('keeps every purchase in the current month, even on the 1st', () => {
    const purchases = demoEntries(new Date(2027, 0, 1)).filter((e) => e.purchase)

    expect(purchases.length).toBeGreaterThan(0)
    expect(purchases.every((e) => e.date === '2027-01-01')).toBe(true)
  })
})
