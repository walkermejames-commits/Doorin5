import Link from "next/link";
import { CheckCircle2, CircleX } from "lucide-react";
import { getPilotAudit } from "../../lib/pilot-audit";
import { PageShell } from "../../components/ui/PageShell";
import { SectionCard } from "../../components/ui/SectionCard";

export const dynamic = "force-dynamic";

export default async function ReadinessPage() {
  const audit = await getPilotAudit();
  const green = audit.launchChecklist.filter((item) => item.ok).length;
  const liveReady = audit.launchChecklist.every((item) => item.ok);

  return (
    <PageShell
      eyebrow="Live launch blocker checklist"
      title={liveReady ? "Green: ready for a controlled local launch." : "Red items remain before taking live money."}
      intro={`${green} of ${audit.launchChecklist.length} launch checks are green. Local fallback can still be used for a no-secrets walkthrough.`}
    >
      <div className={`mb-6 rounded-2xl p-5 text-white ${liveReady ? "bg-[#0f6b4f]" : "bg-[#8f2345]"}`}>
        <p className="text-sm font-black uppercase tracking-wide">Overall</p>
        <p className="mt-1 text-2xl font-black">{liveReady ? "LIVE TEST READY" : "DO NOT TAKE LIVE PAYMENT YET"}</p>
        <p className="mt-2 text-sm leading-6">Test locally now. Switch to real customers only when every row below is green.</p>
      </div>

      <SectionCard title="Plain-English launch checks">
        <div className="space-y-3">
          {audit.launchChecklist.map((item) => (
            <article key={item.label} className={`rounded-2xl border p-4 ${item.ok ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}>
              <div className="flex items-start gap-3">
                {item.ok ? <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={22} /> : <CircleX className="mt-0.5 shrink-0 text-red-700" size={22} />}
                <div>
                  <h2 className={`font-black ${item.ok ? "text-emerald-900" : "text-red-900"}`}>{item.ok ? "GREEN" : "RED"} — {item.label}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-700">{item.detail}</p>
                  {!item.ok && item.action && <p className="mt-2 text-sm font-black text-red-800">Fix: {item.action}</p>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </SectionCard>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link href="/pilot/walkthrough" className="rounded-xl bg-[#0f6b4f] px-5 py-4 text-center font-black text-white">James&apos;s walkthrough</Link>
        <Link href="/money" className="rounded-xl bg-[#241124] px-5 py-4 text-center font-black text-white">Money readiness</Link>
        <Link href="/fc" className="rounded-xl border border-[#d8cdbd] bg-white px-5 py-4 text-center font-black">Open FC</Link>
      </div>
    </PageShell>
  );
}
