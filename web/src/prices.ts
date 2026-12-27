export const UNITS = ['g', 'kg', 'lb', 'mL', 'L', 'each'] as const
export type Unit = (typeof UNITS)[number]

export interface Offer {
  product: string
  priceCents: number
  /** How much you get for the price, measured in `unit`. */
  size: number
  unit: Unit
}

export interface Purchase {
  /** How many of `size` were bought; fractional for weighed items. */
  quantity: number
  paidCents: number
}

export interface PriceEntry extends Offer {
  id: string
  store: string
  /** YYYY-MM-DD */
  date: string
  /** Absent when the price was only seen, not paid. */
  purchase?: Purchase
}

type Measure = 'g' | 'mL' | 'each'

const CONVERSIONS: Record<Unit, { measure: Measure; factor: number }> = {
  g: { measure: 'g', factor: 1 },
  kg: { measure: 'g', factor: 1000 },
  lb: { measure: 'g', factor: 453.59237 },
  mL: { measure: 'mL', factor: 1 },
  L: { measure: 'mL', factor: 1000 },
  each: { measure: 'each', factor: 1 },
}

const PER: Record<Measure, number> = { g: 100, mL: 100, each: 1 }

export interface UnitPrice {
  cents: number
  measure: Measure
}

export function unitPrice({ priceCents, size, unit }: Offer): UnitPrice {
  const { measure, factor } = CONVERSIONS[unit]
  return { cents: (priceCents * PER[measure]) / (size * factor), measure }
}

export function formatUnitPrice({ cents, measure }: UnitPrice): string {
  if (measure === 'each') return `$${(cents / 100).toFixed(2)} each`
  // Three decimals, because per-100 prices are often only a few cents apart.
  return `$${(cents / 100).toFixed(3)} per 100 ${measure}`
}

/** Makes "  2% Milk " and "2% milk" the same name. */
export function nameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export interface StoreComparison {
  /** The most recent comparable price at this store. */
  entry: PriceEntry
  unitPrice: UnitPrice
  /** Positive when the offer costs more than this past price. */
  differencePercent: number
}

export interface Comparison {
  offer: UnitPrice
  /** Cheapest store first. */
  stores: StoreComparison[]
  /** Entries for this product measured in a way that cannot be compared. */
  incomparableCount: number
}

export function compare(offer: Offer, history: PriceEntry[]): Comparison {
  const offered = unitPrice(offer)
  const sameProduct = history.filter((e) => nameKey(e.product) === nameKey(offer.product))
  const comparable = sameProduct.filter((e) => unitPrice(e).measure === offered.measure)

  const latest = new Map<string, PriceEntry>()
  for (const entry of comparable) {
    const current = latest.get(nameKey(entry.store))
    // Later additions win when two entries share a date.
    if (!current || entry.date >= current.date) latest.set(nameKey(entry.store), entry)
  }

  const stores = [...latest.values()]
    .map((entry) => {
      const past = unitPrice(entry)
      return {
        entry,
        unitPrice: past,
        differencePercent: ((offered.cents - past.cents) / past.cents) * 100,
      }
    })
    .sort((a, b) => a.unitPrice.cents - b.unitPrice.cents)

  return { offer: offered, stores, incomparableCount: sameProduct.length - comparable.length }
}
