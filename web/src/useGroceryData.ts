import { useEffect, useState } from 'react'
import type { PriceEntry } from './prices'
import type { NewEntry, Store } from './store'

export function useGroceryData(store: Store) {
  const [entries, setEntries] = useState<PriceEntry[]>([])
  const [budgetCents, setBudgetCents] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    store.load().then(
      (data) => {
        if (cancelled) return
        setEntries(data.entries)
        setBudgetCents(data.budgetCents)
        setLoaded(true)
      },
      () => !cancelled && setError('Could not load your data. Reload to try again.'),
    )
    return () => {
      cancelled = true
    }
  }, [store])

  /** Returns false if the change did not reach the store. */
  async function attempt(change: () => Promise<void>): Promise<boolean> {
    try {
      setError('')
      await change()
      return true
    } catch {
      setError('That change was not saved. Check your connection and try again.')
      return false
    }
  }

  return {
    entries,
    budgetCents,
    loaded,
    error,
    add: (added: NewEntry[]) =>
      attempt(async () => {
        const saved = await store.add(added)
        setEntries((all) => [...all, ...saved])
      }),
    remove: (id: string) =>
      attempt(async () => {
        await store.remove(id)
        setEntries((all) => all.filter((e) => e.id !== id))
      }),
    setBudget: (cents: number) =>
      attempt(async () => {
        await store.setBudget(cents)
        setBudgetCents(cents)
      }),
  }
}
