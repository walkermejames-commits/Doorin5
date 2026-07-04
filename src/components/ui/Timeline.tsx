import { CheckCircle2, Circle } from "lucide-react";

type TimelineStep = {
  status: string;
  label: string;
  done: boolean;
  active: boolean;
};

export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <div className="space-y-3">
      {steps.map((step) => (
        <div
          key={step.status}
          className={`flex items-center gap-3 rounded-2xl border p-4 ${
            step.active ? "border-[var(--duck-gold)] bg-[rgba(201,164,93,0.12)]" : step.done ? "border-[var(--duck-bronze)] bg-[var(--duck-background-panel)]" : "border-[var(--duck-bronze)] bg-[rgba(255,255,255,0.04)] text-[var(--duck-text-muted)]"
          }`}
        >
          <span className={`flex size-9 items-center justify-center rounded-full ${step.done ? "bg-[var(--duck-gold)] text-[#080606]" : "bg-[var(--duck-background-panel-soft)] text-[var(--duck-text-muted)]"}`}>
            {step.done ? <CheckCircle2 size={18} /> : <Circle size={16} />}
          </span>
          <div>
            <p className="font-black">{step.label}</p>
            {step.active && <p className="text-sm font-semibold text-[var(--duck-gold)]">Current step</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
