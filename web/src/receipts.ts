import type { SupabaseClient } from '@supabase/supabase-js'
import { isoDate } from './budget'

export interface Receipt {
  id: string
  store: string
  date: string
  /** Where the photo is kept. */
  path: string
  /** A link the browser can show the photo from. Signed links expire after an hour. */
  url: string
}

export interface ReceiptStore {
  load(): Promise<Receipt[]>
  add(photo: Blob, store: string, date: string): Promise<Receipt>
  remove(receipt: Receipt): Promise<void>
}

const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" font-family="monospace" font-size="15">
<rect width="300" height="400" fill="#fff"/>
<g text-anchor="middle"><text x="150" y="44" font-size="22">METRO</text><text x="150" y="68">Sample receipt</text></g>
<text x="24" y="130">Rice 2 kg</text><text x="24" y="160">Coffee 930 g</text><text x="24" y="230">TOTAL</text>
<g text-anchor="end"><text x="276" y="130">12.99</text><text x="276" y="160">21.99</text><text x="276" y="230">34.98</text></g>
<path d="M24 195H276" stroke="#000" stroke-dasharray="6 4"/></svg>`

/** Keeps receipts in memory, so they last until the page reloads. */
export function demoReceiptStore(): ReceiptStore {
  let receipts: Receipt[] = [
    {
      id: 'sample',
      store: 'Metro',
      date: isoDate(),
      path: '',
      url: `data:image/svg+xml,${encodeURIComponent(SAMPLE)}`,
    },
  ]
  return {
    load: async () => receipts,
    async add(photo, store, date) {
      const id = crypto.randomUUID()
      const receipt = { id, store, date, path: '', url: URL.createObjectURL(photo) }
      receipts = [...receipts, receipt]
      return receipt
    },
    async remove({ id }) {
      receipts = receipts.filter((r) => r.id !== id)
    },
  }
}

const LINK_SECONDS = 60 * 60

/** Photos go in a private bucket; a table row records the store and date of each. */
export function supabaseReceiptStore(client: SupabaseClient, userId: string): ReceiptStore {
  const bucket = client.storage.from('receipts')

  return {
    async load() {
      const { data, error } = await client
        .from('receipts')
        .select('id, store, date, path')
        .order('date', { ascending: false })
      if (error) throw error
      const rows = data as Omit<Receipt, 'url'>[]
      if (rows.length === 0) return []

      const links = await bucket.createSignedUrls(
        rows.map((r) => r.path),
        LINK_SECONDS,
      )
      if (links.error) throw links.error
      const urls = new Map(links.data.map((link) => [link.path, link.signedUrl]))
      return rows.map((row) => ({ ...row, url: urls.get(row.path) ?? '' }))
    },

    async add(photo, store, date) {
      const path = `${userId}/${crypto.randomUUID()}.jpg`
      const upload = await bucket.upload(path, photo, { contentType: 'image/jpeg' })
      if (upload.error) throw upload.error

      const { data, error } = await client
        .from('receipts')
        .insert({ store, date, path })
        .select('id, store, date, path')
        .single()
      if (error) {
        // Don't leave a photo behind that nothing points to.
        await bucket.remove([path])
        throw error
      }

      const link = await bucket.createSignedUrl(path, LINK_SECONDS)
      // The receipt is saved either way; a missing link only blanks the preview until reload.
      return { ...(data as Omit<Receipt, 'url'>), url: link.data?.signedUrl ?? '' }
    },

    async remove({ id, path }) {
      // Photo first: if the row delete then fails, the receipt is still listed and can be retried.
      const file = await bucket.remove([path])
      if (file.error) throw file.error
      const { error } = await client.from('receipts').delete().eq('id', id)
      if (error) throw error
    },
  }
}
