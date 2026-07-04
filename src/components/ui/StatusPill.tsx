import { statusLabels, type OrderStatus, quoteStatusLabels, type QuoteStatus } from "../../lib/local-delivery";

export function StatusPill({ status, label }: { status?: OrderStatus | QuoteStatus | string; label?: string }) {
  const display = label ?? (status && status in statusLabels ? statusLabels[status as OrderStatus] : status && status in quoteStatusLabels ? quoteStatusLabels[status as QuoteStatus] : status);
  return (
    <span className="inline-flex w-fit items-center rounded-full border border-[var(--duck-bronze)] bg-[rgba(201,164,93,0.12)] px-3 py-1 text-xs font-black uppercase tracking-wide text-[var(--duck-gold)]">
      {display}
    </span>
  );
}
