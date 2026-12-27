import { useState } from 'react'
import type { NewEntry } from './store'

// Where prices were saved before accounts existed.
const KEY = 'grocery-budget.prices'

function read(): NewEntry[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(saved)) return []
    return saved.map(({ id: _oldId, ...entry }) => entry as NewEntry)
  } catch {
    return []
  }
}

/** Offers to move prices saved in this browser into the signed-in account. */
export function BrowserImport({ onImport }: { onImport: (e: NewEntry[]) => Promise<boolean> }) {
  const [saved, setSaved] = useState(read)
  const [busy, setBusy] = useState(false)

  if (saved.length === 0) return null

  async function copy() {
    setBusy(true)
    if (await onImport(saved)) {
      localStorage.removeItem(KEY)
      setSaved([])
    }
    setBusy(false)
  }

  return (
    <p className="banner">
      {saved.length} price(s) are saved only in this browser.{' '}
      <button disabled={busy} onClick={copy}>
        Move to my account
      </button>
    </p>
  )
}
