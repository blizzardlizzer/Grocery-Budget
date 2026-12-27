import { type Offer, type Unit, UNITS } from './prices'

export interface OfferDraft {
  product: string
  price: string
  size: string
  unit: Unit
}

export const EMPTY_DRAFT: OfferDraft = { product: '', price: '', size: '', unit: 'g' }

/** Returns null unless the draft has a name, a price of at least one cent and a positive size. */
export function toOffer(draft: OfferDraft): Offer | null {
  const product = draft.product.trim()
  const priceCents = Math.round(Number(draft.price) * 100)
  const size = Number(draft.size)
  if (!product || !(priceCents > 0) || !(size > 0)) return null
  return { product, priceCents, size, unit: draft.unit }
}

export function OfferFields({
  draft,
  onChange,
}: {
  draft: OfferDraft
  onChange: (draft: OfferDraft) => void
}) {
  const set = (changes: Partial<OfferDraft>) => onChange({ ...draft, ...changes })

  return (
    <>
      <label className="wide">
        Product
        <input
          required
          list="products"
          value={draft.product}
          onChange={(e) => set({ product: e.target.value })}
        />
      </label>
      <label>
        Price ($)
        <input
          required
          type="number"
          min="0.01"
          step="0.01"
          value={draft.price}
          onChange={(e) => set({ price: e.target.value })}
        />
      </label>
      <label>
        Size
        <input
          required
          type="number"
          min="0.001"
          step="any"
          value={draft.size}
          onChange={(e) => set({ size: e.target.value })}
        />
      </label>
      <label>
        Unit
        <select value={draft.unit} onChange={(e) => set({ unit: e.target.value as Unit })}>
          {UNITS.map((unit) => (
            <option key={unit}>{unit}</option>
          ))}
        </select>
      </label>
    </>
  )
}
