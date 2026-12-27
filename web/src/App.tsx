import { type FormEvent, useMemo, useState } from 'react'
import { BrowserImport } from './BrowserImport'
import { BudgetPanel } from './BudgetPanel'
import { dollars, isoDate } from './budget'
import { EMPTY_DRAFT, OfferFields, toOffer } from './OfferFields'
import { SignInForm } from './SignInForm'
import { compare, formatUnitPrice, nameKey, type Offer, type PriceEntry, unitPrice } from './prices'
import { demoStore, type NewEntry, type Store, supabaseStore } from './store'
import { supabase, useSession } from './supabase'
import { useGroceryData } from './useGroceryData'


function unique(names: string[]): string[] {
  return [...new Map(names.map((name) => [nameKey(name), name])).values()].sort()
}


// Read once: switching modes is a link, which reloads the page.
const demo = new URLSearchParams(window.location.search).has('demo')

export function App() {
  return (
    <main>
      <h1>Grocery Budget</h1>
      {demo ? <Demo /> : <Account />}
    </main>
  )
}

function Demo() {
  return (
    <>
      <p className="banner">
        Demo with made-up data. Changes are not saved. <a href="?">Exit demo</a>
      </p>
      <Tracker store={demoStore} />
    </>
  )
}

function Account() {
  const session = useSession()
  if (session === undefined) return <p>Loading…</p>

  if (!session || !supabase) {
    return (
      <section>
        <h2>Track what you pay for groceries</h2>
        <p>
          Grocery Budget is a free tool for recording grocery prices, checking whether a new price is
          better than what you paid before, and tracking a monthly budget.
        </p>
        <p>Sign in to save your prices and budget.</p>
        {supabase && <SignInForm />}
        <p>
          <a href="?demo">Try the demo with sample data</a>, no account needed.
        </p>
      </section>
    )
  }

  return <SignedIn key={session.user.id} userId={session.user.id} email={session.user.email} />
}

function SignedIn({ userId, email }: { userId: string; email?: string }) {
  // Account only renders this when Supabase is configured.
  const store = useMemo(() => supabaseStore(supabase!, userId), [userId])

  return (
    <>
      <p>
        Signed in as {email}.{' '}
        <button className="link" onClick={() => supabase!.auth.signOut()}>
          Sign out
        </button>
      </p>
      <Tracker store={store} importFromBrowser />
    </>
  )
}

function Tracker({ store, importFromBrowser }: { store: Store; importFromBrowser?: boolean }) {
  const { entries, budgetCents, loaded, error, add, remove, setBudget } = useGroceryData(store)
  const alert = error && (
    <p role="alert" className="worse">
      {error}
    </p>
  )

  if (!loaded) return alert || <p>Loading…</p>

  return (
    <>
      {alert}
      {importFromBrowser && <BrowserImport onImport={add} />}
      <BudgetPanel entries={entries} budgetCents={budgetCents} onChange={setBudget} />
      <CompareForm entries={entries} />
      <AddForm onAdd={(entry) => add([entry])} />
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
    </>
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

function AddForm({ onAdd }: { onAdd: (entry: NewEntry) => Promise<boolean> }) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [store, setStore] = useState('')
  const [date, setDate] = useState(() => isoDate())
  const [bought, setBought] = useState(false)
  const [quantity, setQuantity] = useState('1')
  const [paid, setPaid] = useState('')
  const shelfTotal = Math.round(Number(draft.price) * 100 * Number(quantity))

  const [saving, setSaving] = useState(false)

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
        <button disabled={saving}>Save price</button>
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
