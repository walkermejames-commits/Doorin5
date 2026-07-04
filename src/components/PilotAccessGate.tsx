"use client";

import type React from "react";
import { FormEvent, useMemo, useState } from "react";
import { LockKeyhole, Loader2 } from "lucide-react";

type PilotRole = "fc" | "driver";

const roleLabels: Record<PilotRole, string> = {
  fc: "FC dashboard",
  driver: "Driver board",
};

const demoHints: Record<PilotRole, string> = {
  fc: "Local fallback hint: fc-demo",
  driver: "Local fallback hint: driver-demo",
};

export function PilotAccessGate({ role, children }: { role: PilotRole; children: React.ReactNode }) {
  const storageKey = useMemo(() => `doorin5_${role}_access`, [role]);
  const [allowed, setAllowed] = useState(() => (typeof window === "undefined" ? false : window.sessionStorage.getItem(`doorin5_${role}_access`) === "accepted"));
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showDemoHint] = useState(() => (typeof window === "undefined" ? false : ["localhost", "127.0.0.1"].includes(window.location.hostname)));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/pilot/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, code }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Access code was not accepted.");
      window.sessionStorage.setItem(storageKey, "accepted");
      setAllowed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Access code was not accepted.");
    } finally {
      setLoading(false);
    }
  }

  if (allowed) return <>{children}</>;

  return (
    <main className="min-h-screen bg-[var(--duck-background-primary)] px-4 py-10 text-[var(--duck-cream)]">
      <section className="surface-card mx-auto max-w-md rounded-lg p-6 shadow-xl shadow-black/20">
        <LockKeyhole className="text-[var(--duck-gold)]" size={30} />
        <h1 className="mt-4 text-2xl font-black">{roleLabels[role]} access</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--duck-text-muted)]">
          Enter the pilot access code for this browser session. This is intentionally light auth for the MVP pilot.
        </p>
        {showDemoHint && <p className="mt-4 rounded-lg border border-[var(--duck-bronze)] bg-[rgba(201,164,93,0.12)] p-3 text-sm font-black text-[var(--duck-gold)]">{demoHints[role]}</p>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-sm font-black">Access code</span>
            <input value={code} onChange={(event) => setCode(event.target.value)} className="input mt-2" autoComplete="off" />
          </label>
          {error && <p className="rounded-lg bg-[rgba(168,75,75,0.16)] p-3 text-sm font-bold text-[#f0b0a8]">{error}</p>}
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-velvet)] px-5 py-3 font-black text-[var(--duck-cream)] disabled:opacity-50"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            Unlock
          </button>
        </form>
      </section>
    </main>
  );
}
