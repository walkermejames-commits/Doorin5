import { getRuntimeConfig } from "./runtime-config";

export function getPilotAudit() {
  const config = getRuntimeConfig();
  const stripeWebhookConfigured = config.missingEnvVars.every((name) => name !== "STRIPE_WEBHOOK_SECRET");
  const orderCreationReady = config.persistenceReady || config.localFallbackEnabled;
  const checkoutReady = config.paymentsReady;
  const trackingReady = config.persistenceReady || config.localFallbackEnabled;
  const fcDispatchReady = config.driverWorkflowReady && orderCreationReady;
  const restrictedItemVerificationReady = config.persistenceReady || config.localFallbackEnabled;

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
  };
}
