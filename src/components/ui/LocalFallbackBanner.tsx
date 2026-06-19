import { CircleAlert } from "lucide-react";
import { getRuntimeConfig } from "../../lib/runtime-config";

export function LocalFallbackBanner() {
  if (!getRuntimeConfig().localFallbackEnabled) return null;

  return (
    <div className="bg-[#241124] px-3 py-2 text-[#fff8ec]">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center text-xs font-black uppercase tracking-wide">
        <CircleAlert size={15} />
        Local fallback: test payments only; state resets when the server restarts
      </div>
    </div>
  );
}
