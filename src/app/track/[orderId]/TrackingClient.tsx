'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { PilotModePill } from '../../../components/PilotModePill';
import { Timeline } from '../../../components/ui/Timeline';
import { StatusPill } from '../../../components/ui/StatusPill';
import { formatMoney, type DeliveryQuote } from '../../../lib/local-delivery';

type TimelineStep = {
  status: string;
  label: string;
  done: boolean;
  active: boolean;
};

type TrackingSummary = {
  mode?: 'local_fallback' | 'supabase';
  id: string;
  customerName: string;
  postcode: string;
  status: string;
  paymentStatus?: string;
  statusLabel: string;
  ageCheckRequired: boolean;
  pickupHint: string;
  dropoffAddress: string;
  dropoffPostcode: string;
  driverName?: string | null;
  itemCount: number;
  estimatedFeePence: number;
  timeline: TimelineStep[];
  statusEvents?: Array<{ id: string; actor: string; toStatus: string; note?: string | null; createdAt: string }>;
  quote?: DeliveryQuote | null;
};

export function TrackingClient({ orderId }: { orderId: string }) {
  const [summary, setSummary] = useState<TrackingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;

    async function loadTracking() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/orders/${orderId}`, { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? 'Tracking could not be loaded.');
        const nextSummary = payload.data?.data ?? payload.data ?? payload;
        if (!Array.isArray(nextSummary.timeline)) throw new Error('Tracking response did not include a timeline.');
        if (alive) setSummary(nextSummary);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Tracking could not be loaded.');
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadTracking();
    const refresh = window.setInterval(loadTracking, 10000);
    return () => {
      alive = false;
      window.clearInterval(refresh);
    };
  }, [orderId]);

  return (
    <main className="min-h-screen text-[var(--duck-cream)]">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-background-panel)] p-5 text-[var(--duck-cream)] shadow-xl shadow-black/20 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--duck-text-muted)] hover:text-[var(--duck-cream)]">
                <ArrowLeft size={16} />
                Back to Doorin5
              </Link>
              <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Customer tracking</h1>
              <p className="mt-2 w-[calc(100vw-4rem)] text-sm leading-6 text-[var(--duck-text-muted)] sm:w-auto sm:max-w-2xl sm:text-base">A readable lifecycle timeline for persisted orders and local fallback walkthroughs.</p>
            </div>
            <PilotModePill label={summary?.mode === 'local_fallback' ? 'Local fallback tracking' : 'Pilot tracking'} />
          </div>
        </div>

        <section className="surface-card mt-6 rounded-lg p-5 sm:p-7">
          {loading && !summary ? (
            <div className="flex items-center gap-3 rounded-lg bg-[rgba(255,255,255,0.05)] p-4 text-sm font-bold text-[var(--duck-text-muted)]">
              <Loader2 className="animate-spin" size={18} />
              Loading tracking
            </div>
          ) : error ? (
            <div className="rounded-lg bg-[rgba(168,75,75,0.16)] p-4 text-sm font-bold text-[#f0b0a8]">{error}</div>
          ) : summary ? (
            <>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-sm font-bold uppercase tracking-wide text-[var(--duck-gold)]">Tracking</p>
                  <h1 className="mt-2 text-3xl font-black">{summary.id}</h1>
                  <p className="mt-2 text-[var(--duck-text-muted)]">
                    {summary.customerName} · {summary.dropoffPostcode ?? summary.postcode}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusPill label={summary.statusLabel} />
                  <StatusPill label={`Payment: ${paymentLabel(summary.paymentStatus)}`} />
                </div>
              </div>

              {summary.quote && (
                <div className="mt-6 rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-background-panel-soft)] p-5 text-[var(--duck-cream)]">
                  <p className="text-sm font-black uppercase tracking-wide text-[var(--duck-gold)]">FC quote total</p>
                  <p className="mt-1 text-3xl font-black">{formatMoney(summary.quote.totalPence)}</p>
                  {summary.quote.fcNotes && <p className="mt-3 text-sm leading-6 text-[var(--duck-text-muted)]">{summary.quote.fcNotes}</p>}
                </div>
              )}

              {!summary.quote && (
                <div className="mt-6 rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-background-panel-soft)] p-5 text-[var(--duck-cream)]">
                  <p className="text-sm font-black uppercase tracking-wide text-[var(--duck-gold)]">Estimated delivery fee</p>
                  <p className="mt-1 text-3xl font-black">{formatMoney(summary.estimatedFeePence)}</p>
                  <p className="mt-3 text-sm leading-6 text-[var(--duck-text-muted)]">Pilot fee shown for this order. Local fallback orders are temporary and may reset.</p>
                </div>
              )}

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Info label="Pickup" value={summary.pickupHint || 'FC confirming pickup'} />
                <Info label="Dropoff" value={`${summary.dropoffAddress} (${summary.dropoffPostcode ?? summary.postcode})`} />
                <Info label="Driver" value={summary.driverName ?? 'Not assigned yet'} />
                <Info label="Items" value={`${summary.itemCount} item${summary.itemCount === 1 ? '' : 's'}`} />
                <Info label="Payment" value={paymentLabel(summary.paymentStatus)} />
                <Info label="Age check" value={summary.ageCheckRequired ? 'Required before handover' : 'Not required'} />
              </div>

              <div className="mt-7">
                <Timeline steps={summary.timeline} />
              </div>

              {summary.statusEvents?.length ? (
                <div className="mt-6 rounded-lg bg-[rgba(255,255,255,0.05)] p-4">
                  <p className="text-sm font-black uppercase tracking-wide text-[var(--duck-text-muted)]">Persisted status events</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {summary.statusEvents.map((event) => (
                      <li key={event.id} className="rounded-lg bg-[var(--duck-background-panel-soft)] p-3">
                        <span className="font-black">{event.toStatus}</span>
                        <span className="text-[var(--duck-text-muted)]"> by {event.actor}</span>
                        {event.note ? <span className="block text-[var(--duck-text-muted)]">{event.note}</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {summary.ageCheckRequired && (
                <p className="mt-5 rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] p-4 text-sm font-bold text-[#e3bf79]">
                  Valid photo ID will be checked before handover.
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/order" className="rounded-lg border border-[var(--duck-bronze)] bg-[var(--duck-velvet)] px-5 py-3 text-center font-black text-[var(--duck-cream)]">
                  Create another order
                </Link>
                <Link href={`/quote/${summary.id}`} className="rounded-lg border border-[var(--duck-bronze)] bg-white/10 px-5 py-3 text-center font-black text-[var(--duck-cream)]">
                  Quote page
                </Link>
                <Link href="/fc" className="rounded-lg border border-[var(--duck-bronze)] bg-white/10 px-5 py-3 text-center font-black text-[var(--duck-cream)]">
                  FC dashboard
                </Link>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </main>
  );
}

function paymentLabel(status?: string) {
  return status === 'mock_paid' ? 'test paid' : status ?? 'unpaid';
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[rgba(255,255,255,0.05)] p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--duck-text-muted)]">{label}</p>
      <p className="mt-1 font-semibold text-[var(--duck-cream)]">{value}</p>
    </div>
  );
}
