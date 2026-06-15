import { getRuntimeConfig } from "./runtime-config";

export type HealthStatus = "ok" | "warning" | "error";

export function getHealthReport() {
  const config = getRuntimeConfig();

  return {
    status: config.status,
    deploymentMode: config.deploymentMode,
    demoMode: config.demoMode,
    supabaseReady: config.supabaseReady,
    stripeReady: config.stripeReady,
    authReady: config.authReady,
    functioningPilotReady: config.functioningPilotReady,
    persistenceReady: config.persistenceReady,
    paymentsReady: config.paymentsReady,
    driverWorkflowReady: config.driverWorkflowReady,
    localFallbackEnabled: config.localFallbackEnabled,
    missingEnvVars: config.missingEnvVars,
    blockers: config.blockers,
    warnings: config.warnings,
    productionReadiness: config.blockers.length === 0,
    nextAction: config.nextAction,
    timestamp: new Date().toISOString(),
  };
}
