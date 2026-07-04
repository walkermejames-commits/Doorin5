import type { LucideIcon } from "lucide-react";

export function MetricCard({ label, value, icon: Icon }: { label: string; value: string; icon: LucideIcon }) {
  return (
    <div className="surface-card rounded-lg p-5">
      <Icon className="text-[var(--duck-gold)]" size={22} />
      <p className="mt-4 text-sm font-bold text-[var(--duck-text-muted)]">{label}</p>
      <p className="mt-1 text-3xl font-black text-[var(--duck-cream)]">{value}</p>
    </div>
  );
}
