import { describe, expect, it } from 'vitest'
import { fromRow, type NewEntry, toRow } from './store'

const seen: NewEntry = {
  product: 'Eggs',
  store: 'Metro',
  priceCents: 399,
  size: 12,
  unit: 'each',
  date: '2026-12-27',
}

describe('database rows', () => {
  it('round-trips a purchase and a seen price', () => {
    const bought = { ...seen, purchase: { quantity: 2, paidCents: 798 } }

    expect(fromRow({ id: '1', ...toRow(bought) })).toEqual({ id: '1', ...bought })
    expect(fromRow({ id: '2', ...toRow(seen) })).toEqual({ id: '2', ...seen })
  })
})
