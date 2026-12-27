import { dollars, formatDate } from './budget'
import { formatUnitPrice, type PriceEntry, unitPrice } from './prices'

export function HistoryPage({
  entries,
  onRemove,
}: {
  entries: PriceEntry[]
  onRemove: (id: string) => void
}) {
  const newestFirst = [...entries].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <section className="panel">
      <h2>Price history</h2>
      {entries.length === 0 ? (
        <p>
          No prices saved yet. <a href="#/">Add your first price</a>
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Date</th>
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
                <td className="product">{e.product}</td>
                <td>{formatDate(e.date)}</td>
                <td>{e.store}</td>
                <td>
                  {dollars(e.priceCents)} / {e.size} {e.unit}
                </td>
                <td>{formatUnitPrice(unitPrice(e))}</td>
                <td data-label="Paid">
                  {e.purchase ? dollars(e.purchase.paidCents) : 'Seen only'}
                </td>
                <td>
                  <button
                    className="link danger"
                    aria-label={`Delete ${e.product} from ${e.store}, ${formatDate(e.date)}`}
                    onClick={() => onRemove(e.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
