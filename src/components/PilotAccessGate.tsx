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
    <main className="min-h-screen bg-[#fff8ec] px-4 py-10 text-[#241124]">
      <section className="mx-auto max-w-md rounded-2xl border border-[#eadfce] bg-white p-6 shadow-xl shadow-[#241124]/8">
        <LockKeyhole className="text-[#0f6b4f]" size={30} />
        <h1 className="mt-4 text-2xl font-black">{roleLabels[role]} access</h1>
        <p className="mt-2 text-sm leading-6 text-[#726456]">
          Enter the pilot access code for this browser session. This is intentionally light auth for the MVP pilot.
        </p>
        {showDemoHint && <p className="mt-4 rounded-xl bg-[#fff2d5] p-3 text-sm font-black text-[#7a4f00]">{demoHints[role]}</p>}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-sm font-black">Access code</span>
            <input value={code} onChange={(event) => setCode(event.target.value)} className="input mt-2" autoComplete="off" />
          </label>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f6b4f] px-5 py-3 font-black text-white disabled:bg-slate-400"
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            Unlock
          </button>
        </form>
      </section>
    </main>
  );
}
