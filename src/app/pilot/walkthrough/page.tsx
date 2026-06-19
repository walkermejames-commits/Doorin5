"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Copy, ExternalLink, Link2, Loader2 } from "lucide-react";
import { PageShell } from "../../../components/ui/PageShell";
import { SectionCard } from "../../../components/ui/SectionCard";

type LinkResult = { link: string; shareText: string; mode: string; expiresAt: string };

const steps = [
  { title: "1. Check launch status", copy: "Open the red/green checklist. Local fallback should be green; live services stay red until real keys are configured.", href: "/readiness", label: "Open readiness" },
  { title: "2. Create the customer link", copy: "Click the button below, then open the generated link. This is the link James can send to an early customer." },
  { title: "3. Build and pay the basket", copy: "Choose catalogue goods to see RRP, 20% markup, delivery and total. Submit, then complete the local test payment. The customer pays upfront before Doorin5 buys goods." },
  { title: "4. Dispatch in FC", copy: "Open FC, use local code fc-local, find the paid order, and click Assign driver.", href: "/fc", label: "Open FC" },
  { title: "5. Run the driver job", copy: "Open Driver, use local code driver-local, accept the job, move it through shopping, collection and delivery, then save proof.", href: "/driver", label: "Open driver" },
  { title: "6. Confirm completion", copy: "Use the order tracking link shown after payment. Confirm the timeline reaches Completed and the completion record was saved." },
];

export default function PilotWalkthroughPage() {
  const [result, setResult] = useState<LinkResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createCustomerLink() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose: "customer_intake", itemTitle: "a Tunbridge Wells shop order" }),
      });
      const envelope = await response.json();
      if (!response.ok) throw new Error(envelope.error ?? "Link could not be created.");
      setResult(envelope.data ?? envelope);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Link could not be created.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell eyebrow="James's click-by-click guide" title="Run one complete paid-order rehearsal." intro="Use this page from top to bottom. It covers the customer link, upfront payment, FC dispatch, driver progress and saved completion record.">
      <div className="grid gap-5 lg:grid-cols-[1fr_0.38fr]">
        <div className="space-y-4">
          {steps.map((step, index) => (
            <SectionCard key={step.title} title={step.title}>
              <p className="text-sm leading-6 text-[#726456]">{step.copy}</p>
              {index === 1 && (
                <button onClick={createCustomerLink} disabled={loading} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0f6b4f] px-5 py-3 font-black text-white disabled:bg-slate-400">
                  {loading ? <Loader2 className="animate-spin" size={18} /> : <Link2 size={18} />}
                  Create customer link
                </button>
              )}
              {step.href && <Link href={step.href} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#241124] px-5 py-3 font-black text-white">{step.label} <ExternalLink size={16} /></Link>}
            </SectionCard>
          ))}
        </div>

        <aside className="space-y-4">
          <SectionCard title="Generated customer link">
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
            {result ? (
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-sm font-black text-[#0f6b4f]"><CheckCircle2 size={17} /> {result.mode}</p>
                <a href={result.link} className="block break-all rounded-xl bg-[#e8f4ed] p-3 text-sm font-bold text-[#0f6b4f] underline">{result.link}</a>
                <button onClick={() => navigator.clipboard.writeText(result.shareText)} className="inline-flex items-center gap-2 rounded-xl border border-[#d8cdbd] bg-white px-4 py-3 text-sm font-black"><Copy size={16} /> Copy share message</button>
              </div>
            ) : <p className="text-sm leading-6 text-[#726456]">Click step 2 to create a 24-hour tokenised link.</p>}
          </SectionCard>
          <SectionCard title="Local access codes">
            <p className="text-sm"><strong>FC:</strong> <code>fc-local</code></p>
            <p className="mt-2 text-sm"><strong>Driver:</strong> <code>driver-local</code></p>
          </SectionCard>
        </aside>
      </div>
    </PageShell>
  );
}
