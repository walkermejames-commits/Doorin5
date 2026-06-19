import { getAvailableFulfilmentFloat } from "./fulfilment-float";
import { PRODUCT_CATALOG } from "./product-catalog";
import { getRuntimeConfig } from "./runtime-config";

export type LaunchCheck = {
  label: string;
  ok: boolean;
  detail: string;
  action?: string;
};

export async function getPilotAudit() {
  const config = getRuntimeConfig();
  const availableFloat = await getAvailableFulfilmentFloat().catch(() => 0);
  const stripeWebhookReady = config.stripeReady && !config.missingEnvVars.includes("STRIPE_WEBHOOK_SECRET");
  const cataloguePricingVerified = PRODUCT_CATALOG.every((product) => !product.sourceNote.toLowerCase().includes("starter estimate"));
  const localWalkthroughReady = config.functioningPilotReady && config.localFallbackEnabled;
  const livePaymentsReady = config.stripeReady && stripeWebhookReady && config.persistenceReady;
  const canTakeLivePayment = livePaymentsReady && config.authReady && availableFloat >= 2000 && cataloguePricingVerified;

  const launchChecklist: LaunchCheck[] = [
    {
      label: "Local fallback walkthrough",
      ok: localWalkthroughReady || config.persistenceReady,
      detail: localWalkthroughReady ? "Works without secrets for a safe rehearsal." : "Persistent mode is configured.",
    },
    {
      label: "Persistent Supabase orders",
      ok: config.persistenceReady,
      detail: config.persistenceReady ? "Orders, status events and completion proof use Supabase." : "Local orders reset when the server restarts.",
      action: "Add the three Supabase environment variables and apply schema + migration.",
    },
    {
      label: "Stripe Checkout",
      ok: config.stripeReady,
      detail: config.stripeReady ? "Checkout is configured." : "Only the local test-payment path is available.",
      action: "Add Stripe test keys and webhook secret, then rehearse with the Stripe CLI.",
    },
    {
      label: "Signed Stripe webhook",
      ok: stripeWebhookReady,
      detail: stripeWebhookReady ? "Raw-body signature verification is configured." : "Live payments cannot be fulfilled safely yet.",
      action: "Set STRIPE_WEBHOOK_SECRET and send a signed checkout.session.completed event.",
    },
    {
      label: "FC and driver access codes",
      ok: config.authReady,
      detail: config.authReady ? "Pilot dashboards require configured passcodes." : "Local fallback codes are for localhost walkthroughs only.",
      action: "Set strong FC_ACCESS_CODE and DRIVER_ACCESS_CODE values.",
    },
    {
      label: "Product RRP and 20% markup",
      ok: true,
      detail: "Catalogue orders snapshot RRP, markup, final item price, delivery fee and Stripe total.",
    },
    {
      label: "Shop prices verified for launch",
      ok: cataloguePricingVerified,
      detail: cataloguePricingVerified ? "Catalogue RRPs are approved for live sale." : "Catalogue RRPs are still labelled starter estimates.",
      action: "Agree RRPs with the launch shop and update source notes before taking live money.",
    },
    {
      label: "Upfront payment before shopping",
      ok: true,
      detail: "Only paid orders can be dispatched; customer messaging states goods are bought after payment.",
    },
    {
      label: "Completion record persistence",
      ok: config.persistenceReady,
      detail: config.persistenceReady ? "Proof and completed status are saved in Supabase." : "Local fallback saves proof only for the current server session.",
      action: "Use Supabase for any real delivery.",
    },
    {
      label: "Fulfilment float",
      ok: availableFloat >= 2000,
      detail: `£${(availableFloat / 100).toFixed(2)} is currently available; use at least £20 for the controlled launch.`,
      action: "Add and reconcile launch float before the driver shops.",
    },
  ];

  const firstRevenueBlockers = launchChecklist.filter((item) => !item.ok).map((item) => item.label);
  const liveLaunchRiskLevel: "low" | "medium" | "high" = firstRevenueBlockers.length === 0 ? "low" : firstRevenueBlockers.length <= 2 ? "medium" : "high";

  return {
    appBoots: true,
    persistenceReady: config.persistenceReady,
    paymentsReady: config.paymentsReady,
    stripeWebhookConfigured: stripeWebhookReady,
    localFallbackEnabled: config.localFallbackEnabled,
    orderCreationReady: config.persistenceReady || config.localFallbackEnabled,
    checkoutReady: config.paymentsReady,
    trackingReady: config.persistenceReady || config.localFallbackEnabled,
    fcDispatchReady: config.driverWorkflowReady,
    driverWorkflowReady: config.driverWorkflowReady,
    restrictedItemVerificationReady: config.persistenceReady || config.localFallbackEnabled,
    productionBlockers: config.blockers,
    warnings: config.warnings,
    nextAction: config.nextAction,
    livePaymentsReady,
    stripeCheckoutReady: config.stripeReady,
    stripeWebhookReady,
    supabasePersistenceReady: config.persistenceReady,
    orderToPaymentReady: config.paymentsReady,
    paidOrderDispatchReady: config.persistenceReady && config.driverWorkflowReady,
    basketPricingReady: true,
    productCatalogueReady: true,
    cataloguePricingVerified,
    fulfilmentFloatReady: availableFloat >= 2000,
    canTakeGoodsPayment: true,
    canReserveBasketFloat: availableFloat > 0,
    firstRevenueBlockers,
    firstRevenueNextAction: firstRevenueBlockers.length ? launchChecklist.find((item) => !item.ok)?.action ?? "Resolve the first red launch check." : "Run one controlled Stripe test order end to end.",
    liveLaunchRiskLevel,
    canTakeTestPayment: config.paymentsReady,
    canTakeLivePayment,
    canRunLocalFallbackPilot: localWalkthroughReady,
    availableFulfilmentFloatPence: availableFloat,
    maxSafeFirstBasketPence: Math.min(availableFloat, 3000),
    launchChecklist,
  };
}
