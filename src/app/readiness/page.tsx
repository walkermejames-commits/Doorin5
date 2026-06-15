import { getHealthReport } from "../../lib/health";
import { getPilotAudit } from "../../lib/pilot-audit";
import Link from "next/link";

export default async function ReadinessPage() {
  const health = getHealthReport();
  const audit = await getPilotAudit();

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Doorin5 Pilot Readiness</h1>
        <Link href="/money" className="text-blue-600 hover:underline">Check money & revenue readiness →</Link>
      </div>

      <div className="bg-white border rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4">Core Systems</h2>
        <ul className="space-y-2">
          {[
            ["App boots", audit.appBoots],
            ["Order creation path", audit.orderCreationReady],
            ["Checkout handoff", audit.checkoutReady],
            ["Tracking page", audit.trackingReady],
            ["FC dispatch workflow", audit.fcDispatchReady],
            ["Driver workflow", audit.driverWorkflowReady],
            ["Restricted item verification", audit.restrictedItemVerificationReady],
          ].map(([label, ok], i) => (
            <li key={i} className="flex items-center gap-2">
              <span className={ok ? "text-green-600" : "text-red-600"}>
                {ok ? "✅" : "❌"}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white border rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4">Money & Revenue Readiness (NEW)</h2>
        <ul className="space-y-2">
          {[
            ["Basket pricing + 20% markup ready", audit.basketPricingReady],
            ["Product catalogue ready", audit.productCatalogueReady],
            ["Fulfilment float system ready", audit.fulfilmentFloatReady],
            ["Can take goods payment", audit.canTakeGoodsPayment],
            ["Can reserve basket float", audit.canReserveBasketFloat],
            ["Can take test payment", audit.canTakeTestPayment],
            ["Can take live payment", audit.canTakeLivePayment],
          ].map(([label, ok], i) => (
            <li key={i} className="flex items-center gap-2">
              <span className={ok ? "text-green-600" : "text-red-600"}>
                {ok ? "✅" : "❌"}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 text-sm text-gray-600">
          Available fulfilment float: £{(audit.availableFulfilmentFloatPence / 100).toFixed(2)}<br />
          Max safe first basket: £{((audit.maxSafeFirstBasketPence || 2500) / 100).toFixed(2)}<br />
          Live launch risk: <span className="font-semibold">{audit.liveLaunchRiskLevel?.toUpperCase()}</span>
        </div>
      </div>

      {audit.firstRevenueBlockers?.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-xl p-6">
          <h3 className="font-semibold text-yellow-800 mb-2">First Revenue Blockers</h3>
          <ul className="list-disc pl-5 text-sm">
            {audit.firstRevenueBlockers.map((b: string, i: number) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm font-medium">Next action: {audit.firstRevenueNextAction}</p>
        </div>
      )}

      <div className="text-xs text-gray-500">
        Last checked: {new Date().toLocaleString()}<br />
        <Link href="/fc" className="text-blue-600">Go to FC dashboard →</Link>
      </div>
    </div>
  );
}
