"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bike, Clock, Loader2, PackageCheck, PoundSterling, Send, ShieldAlert } from "lucide-react";
import { DeliveryOrder, formatMoney, isDispatchable, statusLabels } from "../../lib/local-delivery";
import { DriverProfile } from "../../lib/driver-assignment";
import { PilotAccessGate } from "../../components/PilotAccessGate";
import { ActionButton } from "../../components/ui/ActionButton";
import { MetricCard } from "../../components/ui/MetricCard";
import { PageShell } from "../../components/ui/PageShell";
import { SectionCard } from "../../components/ui/SectionCard";
import { StatusPill } from "../../components/ui/StatusPill";

type FcOrder = DeliveryOrder & { exception?: string };
type OperationsPayload = { mode: "local_fallback" | "supabase"; orders: FcOrder[]; drivers: DriverProfile[] };
type QuoteDraft = { itemEstimatePence: string; deliveryFeePence: string; serviceFeePence: string; fcNotes: string; expiresInMinutes: string };

const defaultQuote: QuoteDraft = { itemEstimatePence: "1800", deliveryFeePence: "699", serviceFeePence: "150", fcNotes: "", expiresInMinutes: "30" };

export default function FcDashboard() {
  const [orders, setOrders] = useState<FcOrder[]>([]);
  const [drivers, setDrivers] = useState<DriverProfile[]>([]);
  const [mode, setMode] = useState<"local_fallback" | "supabase">("local_fallback");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [quotes, setQuotes] = useState<Record<string, QuoteDraft>>({});

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/operations/summary", { cache: "no-store" });
      const envelope = (await response.json()) as { data?: OperationsPayload; error?: string };
      if (!response.ok) throw new Error(envelope.error ?? "Could not load FC dashboard.");
      const payload = envelope.data ?? { mode: "local_fallback", orders: [], drivers: [] };
      setOrders((payload.orders ?? []).map((order) => ({ ...order, exception: order.ageCheckRequired ? "ID check required" : undefined })));
      setDrivers(payload.drivers ?? []);
      setMode(payload.mode ?? "local_fallback");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load FC dashboard.");
    } finally {
      setLoading(false);
    }
  }

  const queues = useMemo(() => {
    const newRequests = orders.filter((order) => ["request_submitted", "fc_reviewing", "quote_sent", "payment_pending"].includes(order.status) && !isPaidForDispatch(order, mode));
    const quoteSent = orders.filter((order) => order.status === "quote_sent");
    const paidReady = orders.filter((order) => isDispatchable(order) || isLocalFallbackDispatchable(order, mode));
    const active = orders.filter((order) => ["assigned", "accepted", "shopping", "collected", "en_route", "delivered"].includes(order.status));
    const completed = orders.filter((order) => order.status === "completed");
    const exceptions = orders.filter((order) => order.ageCheckRequired && !["completed", "cancelled"].includes(order.status));
    return { newRequests, quoteSent, paidReady, active, completed, exceptions };
  }, [mode, orders]);

  const revenue = orders.reduce((total, order) => total + (order.quote?.totalPence ?? 0), 0);
  async function fcAction(orderId: string, action: "start_review" | "cancel") {
    setBusy(`${action}:${orderId}`);
    setMessage("");
    setError("");
    try {
      const response = await fetch(`/api/fc/orders/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const envelope = await response.json();
      if (!response.ok) throw new Error(envelope.error ?? "FC action failed.");
      setMessage(action === "start_review" ? `${orderId} is now under FC review.` : `${orderId} cancelled.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "FC action failed.");
    } finally {
      setBusy("");
    }
  }

  async function sendQuote(order: FcOrder) {
    const draft = quotes[order.id] ?? defaultQuote;
    setBusy(`quote:${order.id}`);
    setMessage("");
    setError("");
    try {
      const expires = new Date(Date.now() + Number(draft.expiresInMinutes || 30) * 60 * 1000).toISOString();
      const response = await fetch(`/api/quotes/${order.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          itemEstimatePence: Number(draft.itemEstimatePence),
          deliveryFeePence: Number(draft.deliveryFeePence),
          serviceFeePence: Number(draft.serviceFeePence),
          fcNotes: draft.fcNotes || "FC has checked the likely item cost and delivery details.",
          expiresAt: expires,
        }),
      });
      const envelope = await response.json();
      if (!response.ok) throw new Error(envelope.error ?? "Quote could not be sent.");
      setMessage(`Quote sent for ${order.id}.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quote could not be sent.");
    } finally {
      setBusy("");
    }
  }

  async function dispatch(order: FcOrder) {
    const driver = drivers.find((candidate) => candidate.available !== false) ?? drivers[0];
    setBusy(`dispatch:${order.id}`);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, driverId: driver?.id, driverName: driver?.name }),
      });
      const envelope = await response.json();
      if (!response.ok) throw new Error(envelope.error ?? "Could not dispatch order.");
      setMessage(`${order.id} assigned to ${driver?.name ?? "Doorin5 Driver"}.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not dispatch order.");
    } finally {
      setBusy("");
    }
  }

  return (
    <PilotAccessGate role="fc">
      <PageShell
        eyebrow={mode === "supabase" ? "Supabase live" : "Local fallback FC board"}
        title="FC control centre"
        intro="Review customer requests, build quotes, wait for payment, then dispatch paid jobs to drivers."
      >
      <div className="mb-5 flex flex-col gap-3 rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-background-panel)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-black text-[var(--duck-cream)]">Pilot readiness</p>
          <p className="text-sm text-[var(--duck-text-muted)]">Check env setup, pilot mode, Stripe, Supabase and production blockers before showing the app.</p>
        </div>
        <Link href="/readiness" className="rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-velvet)] px-4 py-3 text-center text-sm font-black text-[var(--duck-cream)]">
          Open readiness
        </Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="New requests" value={String(queues.newRequests.length)} icon={PackageCheck} />
        <MetricCard label="Paid dispatch" value={String(queues.paidReady.length)} icon={Bike} />
        <MetricCard label="Quote value" value={formatMoney(revenue)} icon={PoundSterling} />
        <MetricCard label="Exceptions" value={String(queues.exceptions.length)} icon={ShieldAlert} />
      </section>

      {loading && <p className="mt-5 flex items-center gap-2 rounded-lg bg-[rgba(255,255,255,0.05)] p-4 text-sm font-bold text-[var(--duck-text-muted)]"><Loader2 className="animate-spin" size={18} /> Loading operations</p>}
      {message && <p className="mt-5 rounded-lg border border-[var(--duck-bronze)] bg-[rgba(201,164,93,0.12)] p-4 text-sm font-bold text-[var(--duck-gold)]">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-[rgba(168,75,75,0.16)] p-4 text-sm font-bold text-[#f0b0a8]">{error}</p>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <SectionCard title="New requests and quote builder" intro="Start review, price the errand, then send the quote link.">
          <div className="space-y-4">
            {queues.newRequests.length ? (
              queues.newRequests.map((order) => (
                <OrderCard key={order.id} order={order}>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <MoneyField label="Item estimate" value={quotes[order.id]?.itemEstimatePence ?? defaultQuote.itemEstimatePence} onChange={(value) => setQuotes((current) => ({ ...current, [order.id]: { ...(current[order.id] ?? defaultQuote), itemEstimatePence: value } }))} />
                    <MoneyField label="Delivery fee" value={quotes[order.id]?.deliveryFeePence ?? defaultQuote.deliveryFeePence} onChange={(value) => setQuotes((current) => ({ ...current, [order.id]: { ...(current[order.id] ?? defaultQuote), deliveryFeePence: value } }))} />
                    <MoneyField label="Service fee" value={quotes[order.id]?.serviceFeePence ?? defaultQuote.serviceFeePence} onChange={(value) => setQuotes((current) => ({ ...current, [order.id]: { ...(current[order.id] ?? defaultQuote), serviceFeePence: value } }))} />
                  </div>
                  <textarea
                    value={quotes[order.id]?.fcNotes ?? ""}
                    onChange={(event) => setQuotes((current) => ({ ...current, [order.id]: { ...(current[order.id] ?? defaultQuote), fcNotes: event.target.value } }))}
                    className="input mt-3 min-h-24"
                    placeholder="Friendly FC notes to customer"
                  />
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <ActionButton onClick={() => fcAction(order.id, "start_review")} disabled={busy === `start_review:${order.id}` || order.status === "fc_reviewing"} tone="ghost">Start review</ActionButton>
                    <ActionButton onClick={() => sendQuote(order)} disabled={busy === `quote:${order.id}`} tone="primary">Send quote <Send size={16} /></ActionButton>
                    <ActionButton onClick={() => fcAction(order.id, "cancel")} disabled={busy === `cancel:${order.id}`} tone="ghost">Cancel request</ActionButton>
                  </div>
                </OrderCard>
              ))
            ) : (
              <Empty label="No new requests waiting for FC." />
            )}
          </div>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard title="Quote sent" intro="Waiting for customer approval or payment.">
            <OrderList orders={queues.quoteSent} empty="No quotes waiting for customers." />
          </SectionCard>
          <SectionCard title="Exceptions" intro="Age-restricted jobs stay visible here until ID-sensitive handover is complete.">
            <OrderList orders={queues.exceptions} empty="No restricted-item exceptions." />
          </SectionCard>
          <SectionCard title="Paid and ready to dispatch" intro="Only paid jobs can be assigned. Local fallback test-paid jobs are allowed for pilot walkthroughs.">
            <div className="space-y-3">
              {queues.paidReady.length ? queues.paidReady.map((order) => (
                <OrderCard key={order.id} order={order}>
                  <ActionButton onClick={() => dispatch(order)} disabled={busy === `dispatch:${order.id}` || !isPaidForDispatch(order, mode)} tone="primary" className="mt-4 w-full">Assign driver</ActionButton>
                </OrderCard>
              )) : <Empty label="No paid jobs waiting for drivers." />}
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SectionCard title="Active deliveries">
          <OrderList orders={queues.active} empty="No active deliveries." />
        </SectionCard>
        <SectionCard title="Completed">
          <OrderList orders={queues.completed} empty="No completed deliveries yet." />
        </SectionCard>
      </div>
      </PageShell>
    </PilotAccessGate>
  );
}

function OrderCard({ order, children }: { order: FcOrder; children?: React.ReactNode }) {
  return (
    <article className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(255,255,255,0.05)] p-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-black uppercase text-[var(--duck-text-muted)]">{order.id}</p>
          <h3 className="text-lg font-black">{order.customerName}</h3>
          <p className="mt-1 text-sm text-[var(--duck-text-muted)]">{order.pickupHint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill status={order.status} />
          <StatusPill label={`Payment: ${paymentLabel(order.paymentStatus)}`} />
        </div>
      </div>
      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <Info label="Dropoff" value={`${order.dropoffAddress} (${order.postcode})`} />
        <Info label="Urgency" value={order.urgency ?? "ASAP"} />
        <Info label="Total" value={order.quote ? formatMoney(order.quote.totalPence) : "Awaiting quote"} />
      </div>
      <ul className="mt-3 space-y-2">
        {order.items.map((item) => (
          <li key={`${order.id}-${item.name}`} className="rounded-lg bg-[rgba(255,255,255,0.05)] p-3 text-sm font-semibold">
            {item.name} x{item.quantity}{item.ageRestricted ? " - ID check" : ""}
            {item.notes ? <span className="block text-xs text-[var(--duck-text-muted)]">{item.notes}</span> : null}
          </li>
        ))}
      </ul>
      {order.ageCheckRequired && <p className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] p-3 text-sm font-black text-[#e3bf79]"><AlertTriangle size={16} /> Age restriction warning</p>}
      {children}
    </article>
  );
}

function OrderList({ orders, empty }: { orders: FcOrder[]; empty: string }) {
  return <div className="space-y-3">{orders.length ? orders.map((order) => <OrderCard key={order.id} order={order} />) : <Empty label={empty} />}</div>;
}

function isPaidForDispatch(order: FcOrder, mode: "local_fallback" | "supabase") {
  return order.paymentStatus === "paid" || (mode === "local_fallback" && order.paymentStatus === "mock_paid");
}

function isLocalFallbackDispatchable(order: FcOrder, mode: "local_fallback" | "supabase") {
  return mode === "local_fallback" && order.status === "paid" && order.paymentStatus === "mock_paid" && !order.driverId && !order.driverName;
}

function paymentLabel(status?: string) {
  return status === "mock_paid" ? "test paid" : status ?? "unpaid";
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[rgba(255,255,255,0.05)] p-3">
      <p className="text-xs font-black uppercase tracking-wide text-[var(--duck-text-muted)]">{label}</p>
      <p className="mt-1 font-semibold text-[var(--duck-cream)]">{value}</p>
    </div>
  );
}

function MoneyField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-black uppercase text-[var(--duck-text-muted)]">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} type="number" min={0} className="input mt-1" />
    </label>
  );
}

function Empty({ label }: { label: string }) {
  return <p className="rounded-lg border border-dashed border-[var(--duck-bronze)] bg-white/5 p-4 text-sm font-bold text-[var(--duck-text-muted)]">{label}</p>;
}
