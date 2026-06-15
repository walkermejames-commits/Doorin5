import Link from "next/link";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { PageShell } from "../../components/ui/PageShell";
import { SectionCard } from "../../components/ui/SectionCard";
import { getHealthReport } from "../../lib/health";

export default function ReadinessPage() {
  const health = getHealthReport();
  const nextAction = getNextAction(health);

  return (
    <PageShell eyebrow="Pilot readiness" title="Doorin5 demo readiness" intro="A plain-English check of the env setup, demo fallback, payment provider and production blockers.">
      <div className="grid gap-6 lg:grid-cols-[1fr_0.74fr]">
        <SectionCard title="Runtime state">
          <div className="grid gap-3 sm:grid-cols-2">
            <ReadinessTile label="Deployment mode" value={health.deploymentMode} good={health.deploymentMode !== "production" || !health.blockers.length} />
            <ReadinessTile label="Demo mode" value={health.demoMode ? "on" : "off"} good />
            <ReadinessTile label="Supabase ready" value={health.supabaseReady ? "yes" : "no"} good={health.supabaseReady || health.demoMode} />
            <ReadinessTile label="Stripe ready" value={health.stripeReady ? "yes" : "no"} good={health.stripeReady || health.demoMode} />
            <ReadinessTile label="Auth ready" value={health.authReady ? "yes" : "local fallback"} good={health.authReady || health.deploymentMode === "local"} />
            <ReadinessTile label="Overall" value={health.status} good={health.status !== "error"} />
          </div>
        </SectionCard>

        <SectionCard title="Next action">
          <p className="text-lg font-black leading-7 text-[#241124]">{nextAction}</p>
          <div className="mt-5 flex flex-col gap-3">
            <Link href="/order" className="rounded-xl bg-[#0f6b4f] px-5 py-3 text-center font-black text-white">Start order loop</Link>
            <Link href="/fc" className="rounded-xl border border-[#d8cdbd] bg-white px-5 py-3 text-center font-black">Open FC dashboard</Link>
          </div>
        </SectionCard>

        <SectionCard title="Missing env vars">
          <List items={health.missingEnvVars} empty="No missing env vars reported." />
        </SectionCard>
        <SectionCard title="Warnings and blockers">
          <List items={[...health.warnings, ...health.blockers]} empty="No warnings or blockers." />
        </SectionCard>
      </div>
    </PageShell>
  );
}

function getNextAction(health: ReturnType<typeof getHealthReport>) {
  if (health.blockers.length) return "Fix the production blockers before a public pilot.";
  if (!health.authReady) return "Add FC_ACCESS_CODE and DRIVER_ACCESS_CODE before sharing non-local access.";
  if (health.demoMode) return "Demo mode is safe to show locally; add Supabase when you need persistence.";
  if (!health.stripeReady) return "Supabase is ready; add Stripe keys before taking real payments.";
  return "The pilot loop is ready for an end-to-end demo.";
}

function ReadinessTile({ label, value, good }: { label: string; value: string; good: boolean }) {
  const Icon = good ? CheckCircle2 : XCircle;
  return (
    <div className="rounded-2xl bg-[#fffaf1] p-4">
      <Icon className={good ? "text-[#0f6b4f]" : "text-red-700"} size={20} />
      <p className="mt-3 text-xs font-black uppercase text-[#726456]">{label}</p>
      <p className="mt-1 text-xl font-black text-[#241124]">{value}</p>
    </div>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="rounded-2xl bg-[#e8f4ed] p-4 text-sm font-black text-[#0f6b4f]">{empty}</p>;

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 rounded-2xl bg-[#fff2d5] p-4 text-sm font-bold text-[#7a4f00]">
          <AlertTriangle size={18} className="shrink-0" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
