import { type FormEvent, useState } from 'react'
import { formatDate, isoDate } from './budget'
import { EMPTY_DRAFT, OfferFields, toOffer } from './OfferFields'
import { compare, formatUnitPrice, type Offer, type PriceEntry } from './prices'
import type { NewEntry } from './store'

export function CheckPage({
  entries,
  onAdd,
}: {
  entries: PriceEntry[]
  onAdd: (entry: NewEntry) => Promise<boolean>
}) {
  return (
    <div className="columns">
      <CompareForm entries={entries} />
      <AddForm onAdd={onAdd} />
    </div>
  )
}

function CompareForm({ entries }: { entries: PriceEntry[] }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [offer, setOffer] = useState<Offer | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    setOffer(toOffer(draft))
  }

  return (
    <section className="panel">
      <h2>Is this a good price?</h2>
      <form onSubmit={submit}>
        <OfferFields
          draft={draft}
          onChange={(next) => {
            setDraft(next)
            setOffer(null)
          }}
        />
        <button>Compare</button>
      </form>
      {offer && <PriceTag offer={offer} entries={entries} />}
    </section>
  )
}

function PriceTag({ offer, entries }: { offer: Offer; entries: PriceEntry[] }) {
  const result = compare(offer, entries)
  const [amount, ...per] = formatUnitPrice(result.offer).split(' ')

  return (
    <div className="tag" role="status">
      <p className="tag-product">{offer.product}</p>
      <p className="tag-price">
        {amount} <small>{per.join(' ')}</small>
      </p>
      {result.stores.length === 0 ? (
        <p>Nothing to compare with yet. Save a price for this product first.</p>
      ) : (
        <ul>
          {result.stores.map(({ entry, unitPrice, differencePercent }) => {
            const percent = Math.round(Math.abs(differencePercent))
            const verdict =
              percent === 0
                ? 'Same price'
                : `${percent}% ${differencePercent < 0 ? 'cheaper' : 'more expensive'}`
            return (
              <li key={entry.id}>
                <strong className={differencePercent > 0 && percent > 0 ? 'worse' : 'better'}>
                  {verdict}
                </strong>{' '}
                than {entry.store}: {formatUnitPrice(unitPrice)} on {formatDate(entry.date)}
              </li>
            )
          })}
        </ul>
      )}
      {result.incomparableCount > 0 && (
        <p>
          Skipped {result.incomparableCount} past price(s) measured differently (weight, volume or
          count).
        </p>
      )}
    </div>
  )
}

function AddForm({ onAdd }: { onAdd: (entry: NewEntry) => Promise<boolean> }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [store, setStore] = useState('')
  const [date, setDate] = useState(() => isoDate())
  const [bought, setBought] = useState(false)
  const [quantity, setQuantity] = useState('1')
  const [paid, setPaid] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedName, setSavedName] = useState('')
  const shelfTotal = Math.round(Number(draft.price) * 100 * Number(quantity))

  async function submit(event: FormEvent) {
    event.preventDefault()
    const offer = toOffer(draft)
    if (!offer || !store.trim() || saving) return
    const purchase = bought
      ? {
          quantity: Number(quantity),
          paidCents: paid ? Math.round(Number(paid) * 100) : shelfTotal,
        }
      : undefined
    setSaving(true)
    const saved = await onAdd({ ...offer, store: store.trim(), date, purchase })
    setSaving(false)
    // Keep what was typed if saving failed.
    if (!saved) return
    setSavedName(offer.product)
    setDraft(EMPTY_DRAFT)
    setQuantity('1')
    setPaid('')
  }

  return (
    <section className="panel">
      <h2>Add a price</h2>
      <form onSubmit={submit}>
        <OfferFields
          draft={draft}
          onChange={(next) => {
            setDraft(next)
            setSavedName('')
          }}
        />
        <label>
          Store
          <input required list="stores" value={store} onChange={(e) => setStore(e.target.value)} />
        </label>
        <label>
          Date
          <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="check wide">
          <input type="checkbox" checked={bought} onChange={(e) => setBought(e.target.checked)} />I
          bought this
        </label>
        {bought && (
          <>
            <label>
              Quantity
              <input
                required
                type="number"
                min="0.001"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </label>
            <label>
              Amount paid ($)
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder={shelfTotal > 0 ? (shelfTotal / 100).toFixed(2) : ''}
                value={paid}
                onChange={(e) => setPaid(e.target.value)}
              />
            </label>
          </>
        )}
        <button className="wide" disabled={saving}>
          Save price
        </button>
      </form>
      {savedName && (
        <p role="status" className="better">
          Saved {savedName}. <a href="#/history">See price history</a>
        </p>
      )}
    </section>
  )
}
