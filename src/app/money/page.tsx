"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface MoneyAudit {
  appBoots: boolean;
  canTakeGoodsPayment: boolean;
  canTakeTestPayment: boolean;
  canTakeLivePayment: boolean;
  canRunLocalFallbackPilot: boolean;
  availableFulfilmentFloatPence: number;
  firstRevenueBlockers: string[];
  firstRevenueNextAction: string;
  liveLaunchRiskLevel: 'low' | 'medium' | 'high';
  basketPricingReady: boolean;
  fulfilmentFloatReady: boolean;
  productCatalogueReady: boolean;
  // New fields from updated audit
  maxSafeFirstBasketPence?: number;
  stripeCheckoutReady?: boolean;
  stripeWebhookReady?: boolean;
  supabasePersistenceReady?: boolean;
  orderToPaymentReady?: boolean;
  paidOrderDispatchReady?: boolean;
  canReserveBasketFloat?: boolean;
}

export default function MoneyPage() {
  const [audit, setAudit] = useState<MoneyAudit | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/pilot/audit')
      .then(res => res.json())
      .then(data => {
        setAudit(data.data ?? data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8">Loading money readiness...</div>;
  if (!audit) return <div className="p-8 text-red-600">Failed to load audit</div>;

  const canEarn = audit.canTakeGoodsPayment && audit.canTakeTestPayment;
  const statusColor = audit.liveLaunchRiskLevel === 'low' ? 'text-green-600' : audit.liveLaunchRiskLevel === 'medium' ? 'text-yellow-600' : 'text-red-600';

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Doorin5 Money & Revenue Readiness</h1>
        <Link href="/readiness" className="text-blue-600 hover:underline">← Back to Pilot Readiness</Link>
      </div>

      <div className="bg-white border rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className={`text-2xl font-semibold ${statusColor}`}>
            {audit.liveLaunchRiskLevel.toUpperCase()} RISK
          </div>
          <div className="text-sm px-3 py-1 rounded-full bg-gray-100">
            {audit.canTakeLivePayment ? 'READY FOR LIVE MONEY' : audit.canTakeTestPayment ? 'TEST MODE READY' : 'BLOCKED'}
          </div>
        </div>

        <p className="text-lg mb-4">
          {audit.canTakeGoodsPayment 
            ? "✅ App can charge customers for goods + 20% markup + delivery + ID fees."
            : "❌ Goods payment not yet fully wired. Core basket pricing added."}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="font-semibold mb-2">Current Status</div>
            <ul className="space-y-1">
              <li>Local Fallback: {audit.canRunLocalFallbackPilot ? '✅ Enabled' : '❌'}</li>
              <li>Test Payment: {audit.canTakeTestPayment ? '✅ Ready' : '❌ Blocked'}</li>
              <li>Live Payment: {audit.canTakeLivePayment ? '✅ Ready' : '❌ Blocked'}</li>
              <li>Goods Payment: {audit.canTakeGoodsPayment ? '✅ Ready' : '⚠️ Partial (libs added)'}</li>
            </ul>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="font-semibold mb-2">Fulfilment Float</div>
            <div className="text-2xl font-mono">£{(audit.availableFulfilmentFloatPence / 100).toFixed(2)}</div>
            <div className="text-xs text-gray-500">Available to shop goods (local default £50)</div>
            <div className="mt-2 text-xs">Max safe first basket: £{((audit.maxSafeFirstBasketPence || 2500) / 100).toFixed(2)}</div>
          </div>
        </div>
      </div>

      {audit.firstRevenueBlockers.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h3 className="font-semibold text-red-700 mb-3">First Revenue Blockers</h3>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {audit.firstRevenueBlockers.map((b, i) => <li key={i}>{b}</li>)}
          </ul>
          <p className="mt-3 text-sm font-medium">Next action: {audit.firstRevenueNextAction}</p>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 text-sm">
        <h3 className="font-semibold mb-2">Pilot Offer Summary (for /money page)</h3>
        <ul className="space-y-1">
          <li>Doorin5 local errand delivery — Tunbridge Wells first</li>
          <li>Customer pays upfront: goods at RRP + 20% markup + delivery</li>
          <li>From £5.99 core local run | £8.99 wider</li>
          <li>+£2 restricted-item ID-check fee</li>
          <li>Pilot window: 5pm–11pm</li>
          <li>Areas: Tunbridge Wells / Southborough / High Brooms / Rusthall / Pembury / Tonbridge</li>
        </ul>
        <p className="mt-3 text-xs text-gray-600">Customer payment is confirmed before goods are purchased. Stripe paid does not mean payout has reached the bank, so Doorin5 still needs fulfilment float before shopping.</p>
      </div>

      <div className="flex gap-4">
        <Link href="/order" className="px-6 py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800">Request a local delivery →</Link>
        <Link href="/fc" className="px-6 py-3 border rounded-lg font-medium hover:bg-gray-50">FC Dashboard</Link>
        <Link href="/readiness" className="px-6 py-3 border rounded-lg font-medium hover:bg-gray-50">Full Pilot Audit</Link>
      </div>

      <p className="text-xs text-gray-500">This page is for James/FC only. No secrets exposed. First paid pilot checklist in README.</p>
    </div>
  );
}
