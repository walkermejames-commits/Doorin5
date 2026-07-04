import { CircleAlert } from "lucide-react";

export function DemoBanner() {
  return (
    <div className="bg-[var(--duck-velvet-dark)] px-3 py-2 text-[var(--duck-cream)]">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center text-xs font-black uppercase tracking-wide">
        <CircleAlert size={15} />
        Local fallback: FC quote flow, no real payments locally
      </div>
    </div>
  );
}
