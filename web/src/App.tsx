import { useEffect, useMemo } from 'react'
import { BrowserImport } from './BrowserImport'
import { BudgetPage } from './BudgetPage'
import { CheckPage } from './CheckPage'
import { HistoryPage } from './HistoryPage'
import { nameKey } from './prices'
import { demoReceiptStore, type ReceiptStore, supabaseReceiptStore } from './receipts'
import { ReceiptsPage } from './ReceiptsPage'
import { PAGES, useRoute } from './route'
import { SignInForm } from './SignInForm'
import { demoStore, type Store, supabaseStore } from './store'
import { Suggestions } from './SuggestField'
import { supabase, useSession } from './supabase'
import { useGroceryData } from './useGroceryData'

function unique(names: string[]): string[] {
  return [...new Map(names.map((name) => [nameKey(name), name])).values()].sort()
}

// Read once: switching modes is a link, which reloads the page.
const demo = new URLSearchParams(window.location.search).has('demo')

const demoReceipts = demoReceiptStore()

export function App() {
  return <main>{demo ? <Demo /> : <Account />}</main>
}

function Demo() {
  return (
    <Tracker
      store={demoStore}
      receipts={demoReceipts}
      notice={
        <p className="banner">
          Demo with made-up data. Changes are not saved. <a href="?">Exit demo</a>
        </p>
      }
    />
  )
}

function Account() {
  const session = useSession()
  if (session === undefined) return <p>Loading…</p>

  if (!session || !supabase) {
    return (
      <section className="panel narrow">
        <h1>Grocery Budget</h1>
        <p>
          Record what you pay for groceries, check whether a new price is a good one and keep track
          of a monthly budget.
        </p>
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
  const receipts = useMemo(() => supabaseReceiptStore(supabase!, userId), [userId])

  return (
    <Tracker
      store={store}
      receipts={receipts}
      importFromBrowser
      notice={
        <p className="account">
          Signed in as {email}.{' '}
          <button className="link" onClick={() => supabase!.auth.signOut()}>
            Sign out
          </button>
        </p>
      }
    />
  )
}

/** Holds prices and the budget for the pages, so switching pages never reloads or loses it. */
function Tracker({
  store,
  receipts,
  notice,
  importFromBrowser,
}: {
  store: Store
  receipts: ReceiptStore
  notice: React.ReactNode
  importFromBrowser?: boolean
}) {
  const { entries, budgetCents, loaded, error, add, remove, setBudget } = useGroceryData(store)
  const route = useRoute()

  useEffect(() => {
    // Braces matter: some browsers return a Promise here, which React would treat as cleanup.
    window.scrollTo(0, 0)
  }, [route])

  const suggestions = {
    products: unique(entries.map((e) => e.product)),
    stores: unique(['Food Basics', 'Metro', ...entries.map((e) => e.store)]),
  }

  return (
    <Suggestions.Provider value={suggestions}>
      <header className="masthead">
        <h1>Grocery Budget</h1>
        <nav className="tabs" aria-label="Pages">
          {PAGES.map((page) => (
            <a
              key={page.path}
              href={page.path}
              aria-current={page.path === route ? 'page' : undefined}
            >
              {page.label}
            </a>
          ))}
        </nav>
      </header>
      {notice}
      {error && (
        <p role="alert" className="banner worse">
          {error}
        </p>
      )}

      {!loaded ? (
        !error && <p>Loading…</p>
      ) : (
        <>
          {importFromBrowser && <BrowserImport onImport={add} />}
          {route === '#/' && <CheckPage entries={entries} onAdd={(entry) => add([entry])} />}
          {route === '#/history' && <HistoryPage entries={entries} onRemove={remove} />}
          {route === '#/budget' && (
            <BudgetPage entries={entries} budgetCents={budgetCents} onChange={setBudget} />
          )}
          {route === '#/receipts' && <ReceiptsPage store={receipts} />}
        </>
      )}
    </Suggestions.Provider>
  )
}
