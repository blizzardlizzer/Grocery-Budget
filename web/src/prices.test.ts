import { describe, expect, it } from 'vitest'
import { compare, formatUnitPrice, type PriceEntry, unitPrice } from './prices'

function entry(overrides: Partial<PriceEntry>): PriceEntry {
  return {
    id: 'id',
    product: '2% milk',
    store: 'Metro',
    priceCents: 600,
    size: 4,
    unit: 'L',
    date: '2026-12-01',
    ...overrides,
  }
}

describe('unitPrice', () => {
  it('converts weights to a price per 100 g', () => {
    expect(unitPrice(entry({ priceCents: 500, size: 1, unit: 'kg' }))).toEqual({
      cents: 50,
      measure: 'g',
    })
    expect(formatUnitPrice(unitPrice(entry({ priceCents: 399, size: 1, unit: 'lb' })))).toBe(
      '$0.880 per 100 g',
    )
  })

  it('prices counted items individually', () => {
    expect(formatUnitPrice(unitPrice(entry({ priceCents: 480, size: 12, unit: 'each' })))).toBe(
      '$0.40 each',
    )
    expect(formatUnitPrice(unitPrice(entry({ priceCents: 629, size: 4, unit: 'L' })))).toBe(
      '$0.157 per 100 mL',
    )
  })
})

describe('compare', () => {
  const offer = { product: ' 2% Milk ', priceCents: 300, size: 2, unit: 'L' as const }

  it('uses the latest price at each store, cheapest first', () => {
    const result = compare(offer, [
      entry({ id: 'old', priceCents: 400, date: '2026-10-01' }),
      entry({ id: 'new', priceCents: 640, date: '2026-12-01' }),
      entry({ id: 'fb', store: 'Food Basics', priceCents: 500 }),
    ])

    expect(result.stores.map((s) => s.entry.id)).toEqual(['fb', 'new'])
    expect(result.stores[0].differencePercent).toBeCloseTo(20)
    expect(result.stores[1].differencePercent).toBeCloseTo(-6.25)
  })

  it('ignores other products and counts entries it cannot compare', () => {
    const result = compare(offer, [
      entry({ product: 'Eggs', size: 12, unit: 'each' }),
      entry({ size: 500, unit: 'g' }),
    ])

    expect(result.stores).toEqual([])
    expect(result.incomparableCount).toBe(1)
  })
})
