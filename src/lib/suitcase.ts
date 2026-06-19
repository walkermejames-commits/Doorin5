import { getRuntimeConfig } from "./runtime-config";

export type SuitcaseMode = "local_fallback" | "hosted";

export type SuitcaseConfig = {
  appName: string;
  mode: SuitcaseMode;
  serviceArea: string;
  driverName: string;
  appUrl: string;
  sampleTrackingPath: string;
  supabaseConfigured: boolean;
  stripeConfigured: boolean;
  deploymentMode: string;
  authReady: boolean;
  missingEnvVars: string[];
  blockers: string[];
};

export function getSuitcaseConfig(): SuitcaseConfig {
  const config = getRuntimeConfig();

  return {
    appName: "Doorin5",
    mode: config.localFallbackEnabled ? "local_fallback" : "hosted",
    serviceArea: process.env.PILOT_SERVICE_AREA ?? "Tunbridge Wells",
    driverName: process.env.PILOT_DRIVER_NAME ?? "Doorin5 Driver",
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    sampleTrackingPath: "/track/local-1002",
    supabaseConfigured: config.supabaseReady,
    stripeConfigured: config.stripeReady,
    deploymentMode: config.deploymentMode,
    authReady: config.authReady,
    missingEnvVars: config.missingEnvVars,
    blockers: config.blockers,
  };
}
