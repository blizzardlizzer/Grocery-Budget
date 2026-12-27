import { type FormEvent, useState } from 'react'
import { dollars, formatDate, isoDate, spentInMonth } from './budget'
import type { PriceEntry } from './prices'

export function BudgetPage({
  entries,
  budgetCents,
  onChange,
}: {
  entries: PriceEntry[]
  budgetCents: number | null
  onChange: (cents: number) => void
}) {
  const [amount, setAmount] = useState(budgetCents === null ? '' : String(budgetCents / 100))
  const thisMonth = isoDate().slice(0, 7)
  const spent = spentInMonth(entries, thisMonth)
  const month = new Date().toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })
  const purchases = entries
    .filter((e) => e.purchase && e.date.startsWith(thisMonth))
    .sort((a, b) => b.date.localeCompare(a.date))
  const over = budgetCents !== null && spent > budgetCents

  function submit(event: FormEvent) {
    event.preventDefault()
    const cents = Math.round(Number(amount) * 100)
    if (cents > 0) onChange(cents)
  }

  return (
    <div className="columns">
      <section className="panel">
        <h2>Budget for {month}</h2>
        {budgetCents === null ? (
          <p>Set a monthly budget to see what is left.</p>
        ) : (
          <>
            <p className={`remaining ${over ? 'worse' : 'better'}`}>
              {dollars(Math.abs(budgetCents - spent))}
            </p>
            <p>
              {over ? 'over' : 'left of'} your {dollars(budgetCents)} budget
            </p>
            <progress
              className={over ? 'over' : undefined}
              max={budgetCents}
              value={Math.min(spent, budgetCents)}
              aria-label="Budget used"
            />
          </>
        )}
        <form onSubmit={submit}>
          <label>
            Monthly budget ($)
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <button>Save budget</button>
        </form>
      </section>

      <section className="receipt">
        <h2>Bought this month</h2>
        {purchases.length === 0 ? (
          <p>
            Nothing yet. Tick “I bought this” when you <a href="#/">add a price</a>.
          </p>
        ) : (
          <>
            <ul>
              {purchases.map((e) => (
                <li key={e.id}>
                  <span>
                    {e.product}
                    <small>
                      {e.store}, {formatDate(e.date)}
                    </small>
                  </span>
                  <span>{dollars(e.purchase!.paidCents)}</span>
                </li>
              ))}
            </ul>
            <p className="total">
              <span>Total spent</span>
              <span>{dollars(spent)}</span>
            </p>
          </>
        )}
      </section>
    </div>
  )
}
