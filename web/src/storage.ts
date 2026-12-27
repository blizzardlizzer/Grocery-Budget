import { useEffect, useState } from 'react'
import { DEMO_BUDGET_CENTS, demoEntries } from './demo'
import type { PriceEntry } from './prices'

// Browser storage for now; DynamoDB replaces this once the AWS backend exists.
const PRICES_KEY = 'grocery-budget.prices'
const BUDGET_KEY = 'grocery-budget.budget-cents'

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function loadEntries(): PriceEntry[] {
  const saved = load(PRICES_KEY)
  return Array.isArray(saved) ? (saved as PriceEntry[]) : []
}

function loadBudget(): number | null {
  const saved = load(BUDGET_KEY)
  return typeof saved === 'number' ? saved : null
}

/** In demo mode, data lives only in memory and saved data is never read or written. */
export function useGroceryData(demo: boolean) {
  const [entries, setEntries] = useState(() => (demo ? demoEntries() : loadEntries()))
  const [budgetCents, setBudgetCents] = useState(() => (demo ? DEMO_BUDGET_CENTS : loadBudget()))

  useEffect(() => {
    if (!demo) localStorage.setItem(PRICES_KEY, JSON.stringify(entries))
  }, [demo, entries])

  useEffect(() => {
    if (!demo) localStorage.setItem(BUDGET_KEY, JSON.stringify(budgetCents))
  }, [demo, budgetCents])

  return {
    entries,
    budgetCents,
    setBudgetCents,
    add: (entry: Omit<PriceEntry, 'id'>) =>
      setEntries((all) => [...all, { ...entry, id: crypto.randomUUID() }]),
    remove: (id: string) => setEntries((all) => all.filter((e) => e.id !== id)),
  }
}
