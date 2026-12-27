import { type FormEvent, useEffect, useRef, useState } from 'react'
import { formatDate, isoDate } from './budget'
import type { Receipt, ReceiptStore } from './receipts'
import { shrinkPhoto } from './shrinkPhoto'
import { SuggestField } from './SuggestField'

export function ReceiptsPage({ store }: { store: ReceiptStore }) {
  const [receipts, setReceipts] = useState<Receipt[] | null>(null)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState<Receipt | null>(null)

  // Loaded on each visit, so the signed photo links are fresh.
  useEffect(() => {
    let cancelled = false
    store.load().then(
      (loaded) => !cancelled && setReceipts(loaded),
      () => !cancelled && setError('Could not load your receipts. Reload to try again.'),
    )
    return () => {
      cancelled = true
    }
  }, [store])

  async function remove(receipt: Receipt) {
    // A deleted photo cannot be recovered.
    if (!window.confirm(`Delete the ${receipt.store} receipt from ${formatDate(receipt.date)}?`)) {
      return
    }
    try {
      setError('')
      await store.remove(receipt)
      setReceipts((all) => all && all.filter((r) => r.id !== receipt.id))
    } catch {
      setError('The receipt was not deleted. Check your connection and try again.')
    }
  }

  const newestFirst = [...(receipts ?? [])].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      {error && (
        <p role="alert" className="banner worse">
          {error}
        </p>
      )}
      <div className="receipts-layout">
        <UploadForm
          store={store}
          onSaved={(saved) => setReceipts((all) => [...(all ?? []), saved])}
        />
        <section className="panel">
          <h2>Saved receipts</h2>
          {receipts === null ? (
            !error && <p>Loading…</p>
          ) : receipts.length === 0 ? (
            <p>No receipts yet. Add a photo of your last grocery trip.</p>
          ) : (
            <ul className="photos">
              {newestFirst.map((receipt) => {
                const name = `${receipt.store} receipt from ${formatDate(receipt.date)}`
                return (
                  <li key={receipt.id}>
                    <button
                      className="photo"
                      aria-label={`View the ${name}`}
                      onClick={() => setViewing(receipt)}
                    >
                      <img src={receipt.url} alt="" loading="lazy" />
                    </button>
                    <strong>{receipt.store}</strong>
                    <span>{formatDate(receipt.date)}</span>
                    <button
                      className="link danger"
                      aria-label={`Delete the ${name}`}
                      onClick={() => remove(receipt)}
                    >
                      Delete
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
      {viewing && <Viewer receipt={viewing} onClose={() => setViewing(null)} />}
    </>
  )
}

function UploadForm({
  store,
  onSaved,
}: {
  store: ReceiptStore
  onSaved: (receipt: Receipt) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [shop, setShop] = useState('')
  const [date, setDate] = useState(() => isoDate())
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState({ message: '', failed: false })
  const picker = useRef<HTMLInputElement>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!file || !shop.trim() || saving) return
    setSaving(true)
    setStatus({ message: '', failed: false })

    let photo: Blob
    try {
      photo = await shrinkPhoto(file)
    } catch {
      setSaving(false)
      setStatus({ message: 'That file is not a photo this browser can open. Try a JPEG or PNG.', failed: true })
      return
    }

    try {
      onSaved(await store.add(photo, shop.trim(), date))
      setFile(null)
      picker.current!.value = ''
      setStatus({ message: 'Receipt saved.', failed: false })
    } catch {
      setStatus({ message: 'The receipt was not saved. Check your connection and try again.', failed: true })
    }
    setSaving(false)
  }

  return (
    <section className="panel">
      <h2>Add a receipt</h2>
      <form onSubmit={submit}>
        <label className="wide">
          Photo
          <input
            ref={picker}
            required
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <SuggestField label="Store" from="stores" value={shop} onChange={setShop} />
        <label>
          Date
          <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button className="wide" disabled={saving}>
          {saving ? 'Saving…' : 'Save receipt'}
        </button>
      </form>
      <p className="hint">Cover any card or loyalty numbers before you take the photo.</p>
      {status.message && (
        <p role="status" className={status.failed ? 'worse' : 'better'}>
          {status.message}
        </p>
      )}
    </section>
  )
}

function Viewer({ receipt, onClose }: { receipt: Receipt; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="viewer" onClose={onClose} aria-label="Receipt photo">
      <form method="dialog">
        <button autoFocus>Close</button>
      </form>
      <img
        src={receipt.url}
        alt={`${receipt.store} receipt from ${formatDate(receipt.date)}`}
      />
    </dialog>
  )
}
