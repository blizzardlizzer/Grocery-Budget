import type { SupabaseClient } from '@supabase/supabase-js'
import { DEMO_BUDGET_CENTS, demoEntries } from './demo'
import type { PriceEntry, Unit } from './prices'

export type NewEntry = Omit<PriceEntry, 'id'>

/** Where prices and the budget are kept. */
export interface Store {
  load(): Promise<{ entries: PriceEntry[]; budgetCents: number | null }>
  add(entries: NewEntry[]): Promise<PriceEntry[]>
  remove(id: string): Promise<void>
  setBudget(cents: number): Promise<void>
}

/** Keeps nothing: changes last until the page reloads. */
export const demoStore: Store = {
  load: async () => ({ entries: demoEntries(), budgetCents: DEMO_BUDGET_CENTS }),
  add: async (entries) => entries.map((e) => ({ ...e, id: crypto.randomUUID() })),
  remove: async () => {},
  setBudget: async () => {},
}

export interface Row {
  id: string
  product: string
  store: string
  price_cents: number
  size: number
  unit: Unit
  date: string
  quantity: number | null
  paid_cents: number | null
}

export function toRow({ purchase, priceCents, ...entry }: NewEntry): Omit<Row, 'id'> {
  return {
    product: entry.product,
    store: entry.store,
    price_cents: priceCents,
    size: entry.size,
    unit: entry.unit,
    date: entry.date,
    quantity: purchase?.quantity ?? null,
    paid_cents: purchase?.paidCents ?? null,
  }
}

export function fromRow({ price_cents, quantity, paid_cents, ...row }: Row): PriceEntry {
  return {
    id: row.id,
    product: row.product,
    store: row.store,
    priceCents: price_cents,
    size: row.size,
    unit: row.unit,
    date: row.date,
    ...(quantity !== null &&
      paid_cents !== null && { purchase: { quantity, paidCents: paid_cents } }),
  }
}

const COLUMNS = 'id, product, store, price_cents, size, unit, date, quantity, paid_cents'
/** Supabase returns at most this many rows per request by default. */
const PAGE = 1000

/** Row level security limits every query to the signed-in user's rows. */
export function supabaseStore(client: SupabaseClient, userId: string): Store {
  return {
    async load() {
      const budget = await client.from('budgets').select('monthly_cents').maybeSingle()
      if (budget.error) throw budget.error

      const rows: Row[] = []
      for (let from = 0; ; from += PAGE) {
        const page = await client
          .from('price_entries')
          .select(COLUMNS)
          .order('created_at')
          .order('id')
          .range(from, from + PAGE - 1)
        if (page.error) throw page.error
        rows.push(...(page.data as Row[]))
        if (page.data.length < PAGE) break
      }

      return { entries: rows.map(fromRow), budgetCents: budget.data?.monthly_cents ?? null }
    },

    async add(entries) {
      const { data, error } = await client
        .from('price_entries')
        .insert(entries.map(toRow))
        .select(COLUMNS)
      if (error) throw error
      return (data as Row[]).map(fromRow)
    },

    async remove(id) {
      const { error } = await client.from('price_entries').delete().eq('id', id)
      if (error) throw error
    },

    async setBudget(cents) {
      const { error } = await client
        .from('budgets')
        .upsert({ user_id: userId, monthly_cents: cents })
      if (error) throw error
    },
  }
}
