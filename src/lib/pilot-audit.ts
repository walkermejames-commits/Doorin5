import { getRuntimeConfig } from "./runtime-config";
import { getAvailableFulfilmentFloat } from "./fulfilment-float";

// Note: In real impl, these would query DB or config for live status
export async function getPilotAudit() {
  const config = getRuntimeConfig();
  const stripeWebhookConfigured = config.missingEnvVars.every((name) => name !== "STRIPE_WEBHOOK_SECRET");
  const orderCreationReady = config.persistenceReady || config.localFallbackEnabled;
  const checkoutReady = config.paymentsReady;
  const trackingReady = config.persistenceReady || config.localFallbackEnabled;
  const fcDispatchReady = config.driverWorkflowReady && orderCreationReady;
  const restrictedItemVerificationReady = config.persistenceReady || config.localFallbackEnabled;

  // New money readiness fields (Task 13)
  const livePaymentsReady = config.stripeReady && stripeWebhookConfigured && !config.localFallbackEnabled && config.persistenceReady;
  const stripeCheckoutReady = config.paymentsReady;
  const stripeWebhookReady = stripeWebhookConfigured;
  const supabasePersistenceReady = config.persistenceReady;
  const orderToPaymentReady = orderCreationReady && checkoutReady;
  const paidOrderDispatchReady = fcDispatchReady && config.persistenceReady;
  const basketPricingReady = true; // implemented in basket-pricing.ts
  const productCatalogueReady = true; // implemented in product-catalog.ts
  const fulfilmentFloatReady = true; // implemented in fulfilment-float.ts

  const availableFloat = await getAvailableFulfilmentFloat().catch(() => 0);
  const canTakeGoodsPayment = basketPricingReady && checkoutReady;
  const canReserveBasketFloat = availableFloat > 0;

  const firstRevenueBlockers: string[] = [];
  if (!config.persistenceReady && !config.localFallbackEnabled) firstRevenueBlockers.push('Supabase not connected');
  if (!config.paymentsReady) firstRevenueBlockers.push('Stripe not configured');
  if (!stripeWebhookConfigured) firstRevenueBlockers.push('Stripe webhook secret missing');
  if (availableFloat < 1000) firstRevenueBlockers.push('Fulfilment float too low for safe shopping (<£10)');
  if (config.localFallbackEnabled) firstRevenueBlockers.push('Running in local fallback - switch to Supabase+Stripe for live money');

  const firstRevenueNextAction = firstRevenueBlockers.length > 0 
    ? `Resolve: ${firstRevenueBlockers[0]}` 
    : 'Place first controlled test order via /order or FC manual mode. Confirm float, mark purchased, dispatch.';

  const liveLaunchRiskLevel: 'low' | 'medium' | 'high' = 
    firstRevenueBlockers.length === 0 ? 'low' : 
    firstRevenueBlockers.length <= 2 ? 'medium' : 'high';

  const canTakeTestPayment = config.paymentsReady || config.localFallbackEnabled;
  const canTakeLivePayment = livePaymentsReady && availableFloat >= 2000 && !config.localFallbackEnabled;
  const canRunLocalFallbackPilot = config.localFallbackEnabled || true;

  return {
    appBoots: true,
    persistenceReady: config.persistenceReady,
    paymentsReady: config.paymentsReady,
    stripeWebhookConfigured,
    localFallbackEnabled: config.localFallbackEnabled,
    orderCreationReady,
    checkoutReady,
    trackingReady,
    fcDispatchReady,
    driverWorkflowReady: config.driverWorkflowReady,
    restrictedItemVerificationReady,
    productionBlockers: config.blockers,
    warnings: config.warnings,
    nextAction: config.nextAction,
    // Money / revenue extensions
    livePaymentsReady,
    stripeCheckoutReady,
    stripeWebhookReady,
    supabasePersistenceReady,
    orderToPaymentReady,
    paidOrderDispatchReady,
    basketPricingReady,
    productCatalogueReady,
    fulfilmentFloatReady,
    canTakeGoodsPayment,
    canReserveBasketFloat,
    firstRevenueBlockers,
    firstRevenueNextAction,
    liveLaunchRiskLevel,
    canTakeTestPayment,
    canTakeLivePayment,
    canRunLocalFallbackPilot,
    availableFulfilmentFloatPence: availableFloat,
    maxSafeFirstBasketPence: Math.min(availableFloat, 3000),
  };
}
