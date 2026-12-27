import { type FormEvent, useState } from 'react'
import { dollars, isoDate, spentInMonth } from './budget'
import type { PriceEntry } from './prices'

export function BudgetPanel({
  entries,
  budgetCents,
  onChange,
}: {
  entries: PriceEntry[]
  budgetCents: number | null
  onChange: (cents: number) => void
}) {
  const [amount, setAmount] = useState(budgetCents === null ? '' : String(budgetCents / 100))
  const spent = spentInMonth(entries, isoDate().slice(0, 7))
  const month = new Date().toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })

  function submit(event: FormEvent) {
    event.preventDefault()
    const cents = Math.round(Number(amount) * 100)
    if (cents > 0) onChange(cents)
  }

  return (
    <section>
      <h2>Budget for {month}</h2>
      {budgetCents === null ? (
        <p>Spent {dollars(spent)}. Set a budget to see what is left.</p>
      ) : (
        <>
          <p>
            Spent {dollars(spent)} of {dollars(budgetCents)}.{' '}
            {spent > budgetCents ? (
              <strong className="worse">{dollars(spent - budgetCents)} over budget</strong>
            ) : (
              <strong className="better">{dollars(budgetCents - spent)} left</strong>
            )}
          </p>
          <progress max={budgetCents} value={Math.min(spent, budgetCents)} aria-label="Budget used" />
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
  )
}
