import { DeliveryOrder, formatMoney, statusLabels } from "../lib/local-delivery";

export function OrderSummaryCard({ order }: { order: DeliveryOrder }) {
  return (
    <article className="surface-card rounded-lg p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--duck-text-muted)]">{order.id}</p>
          <h2 className="text-xl font-black text-[var(--duck-cream)]">{order.customerName}</h2>
          <p className="mt-1 text-sm text-[var(--duck-text-muted)]">{order.dropoffAddress}</p>
        </div>
        <span className="rounded-full border border-[var(--duck-bronze)] bg-[rgba(201,164,93,0.12)] px-3 py-1 text-xs font-bold text-[var(--duck-gold)]">
          {statusLabels[order.status]}
        </span>
      </div>

      <ul className="mt-4 space-y-2 text-sm text-[var(--duck-cream)]">
        {order.items.map((item) => (
          <li key={`${order.id}-${item.name}`} className="flex justify-between gap-4 rounded-lg bg-[rgba(255,255,255,0.05)] px-3 py-2">
            <span>{item.name}</span>
            <span className="font-bold">x{item.quantity}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--duck-bronze)] pt-4">
        <span className="text-sm text-[var(--duck-text-muted)]">{order.quote ? "Quote total" : "Awaiting FC quote"}</span>
        <span className="font-black text-[var(--duck-cream)]">{order.quote ? formatMoney(order.quote.totalPence) : "Not priced yet"}</span>
      </div>

      {order.ageCheckRequired ? (
        <p className="mt-3 rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] px-3 py-2 text-sm font-semibold text-[#e3bf79]">
          Age check required before handover.
        </p>
      ) : null}
    </article>
  );
}
