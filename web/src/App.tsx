import { type FormEvent, useState } from 'react'
import { BudgetPanel } from './BudgetPanel'
import { dollars, isoDate } from './budget'
import { EMPTY_DRAFT, OfferFields, toOffer } from './OfferFields'
import { compare, formatUnitPrice, nameKey, type Offer, type PriceEntry, unitPrice } from './prices'
import { useGroceryData } from './storage'


function unique(names: string[]): string[] {
  return [...new Map(names.map((name) => [nameKey(name), name])).values()].sort()
}


// Read once: switching modes is a link, which reloads the page.
const demo = new URLSearchParams(window.location.search).has('demo')

export function App() {
  const { entries, budgetCents, setBudgetCents, add, remove } = useGroceryData(demo)

  return (
    <main>
      <h1>Grocery Budget</h1>
      {demo ? (
        <p className="banner">
          Demo with made-up data. Changes are not saved. <a href="?">Exit demo</a>
        </p>
      ) : (
        <p>
          <a href="?demo">Try the demo with sample data</a>
        </p>
      )}
      <BudgetPanel entries={entries} budgetCents={budgetCents} onChange={setBudgetCents} />
      <CompareForm entries={entries} />
      <AddForm onAdd={add} />
      <History entries={entries} onRemove={remove} />

      <datalist id="products">
        {unique(entries.map((e) => e.product)).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <datalist id="stores">
        {unique(['Food Basics', 'Metro', ...entries.map((e) => e.store)]).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </main>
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
    <section>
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
      {offer && <Results offer={offer} entries={entries} />}
    </section>
  )
}

function Results({ offer, entries }: { offer: Offer; entries: PriceEntry[] }) {
  const result = compare(offer, entries)

  return (
    <div role="status">
      <p>
        This price is <strong>{formatUnitPrice(result.offer)}</strong>.
      </p>
      {result.stores.length === 0 ? (
        <p>No past price to compare against yet.</p>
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
                than {entry.store}: {formatUnitPrice(unitPrice)} on {entry.date}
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

function AddForm({ onAdd }: { onAdd: (entry: Omit<PriceEntry, 'id'>) => void }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [store, setStore] = useState('')
  const [date, setDate] = useState(() => isoDate())
  const [bought, setBought] = useState(false)
  const [quantity, setQuantity] = useState('1')
  const [paid, setPaid] = useState('')
  const shelfTotal = Math.round(Number(draft.price) * 100 * Number(quantity))

  function submit(event: FormEvent) {
    event.preventDefault()
    const offer = toOffer(draft)
    if (!offer || !store.trim()) return
    const purchase = bought
      ? {
          quantity: Number(quantity),
          paidCents: paid ? Math.round(Number(paid) * 100) : shelfTotal,
        }
      : undefined
    onAdd({ ...offer, store: store.trim(), date, purchase })
    setDraft(EMPTY_DRAFT)
    setQuantity('1')
    setPaid('')
  }

  return (
    <section>
      <h2>Add a price</h2>
      <form onSubmit={submit}>
        <OfferFields draft={draft} onChange={setDraft} />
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
        <button>Save price</button>
      </form>
    </section>
  )
}

function History({
  entries,
  onRemove,
}: {
  entries: PriceEntry[]
  onRemove: (id: string) => void
}) {
  const newestFirst = [...entries].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <section>
      <h2>Price history</h2>
      {entries.length === 0 ? (
        <p>No prices saved yet.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>Store</th>
                <th>Price</th>
                <th>Unit price</th>
                <th>Paid</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {newestFirst.map((e) => (
                <tr key={e.id}>
                  <td>{e.date}</td>
                  <td>{e.product}</td>
                  <td>{e.store}</td>
                  <td>
                    {dollars(e.priceCents)} / {e.size} {e.unit}
                  </td>
                  <td>{formatUnitPrice(unitPrice(e))}</td>
                  <td>{e.purchase ? dollars(e.purchase.paidCents) : 'Seen only'}</td>
                  <td>
                    <button
                      className="link"
                      aria-label={`Delete ${e.product} from ${e.store}, ${e.date}`}
                      onClick={() => onRemove(e.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
