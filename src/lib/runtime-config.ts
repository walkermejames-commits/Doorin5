export type DeploymentMode = "local" | "preview" | "production";

export type RuntimeConfig = {
  deploymentMode: DeploymentMode;
  supabaseReady: boolean;
  stripeReady: boolean;
  authReady: boolean;
  functioningPilotReady: boolean;
  persistenceReady: boolean;
  paymentsReady: boolean;
  driverWorkflowReady: boolean;
  localFallbackEnabled: boolean;
  missingEnvVars: string[];
  blockers: string[];
  warnings: string[];
  nextAction: string;
  status: "ok" | "warning" | "error";
};

function hasValue(value?: string) {
  return Boolean(value && value.trim().length > 0 && !value.includes("replace_me") && !value.includes("your-project"));
}

function hasStrongAccessCode(value?: string) {
  return hasValue(value) && value !== "fc-local" && value !== "driver-local" && (value?.length ?? 0) >= 8;
}

export function getRuntimeConfig(): RuntimeConfig {
  const missingEnvVars: string[] = [];

  if (!hasValue(process.env.NEXT_PUBLIC_SUPABASE_URL)) missingEnvVars.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!hasValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) missingEnvVars.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!hasValue(process.env.SUPABASE_SERVICE_ROLE_KEY)) missingEnvVars.push("SUPABASE_SERVICE_ROLE_KEY");

  if (!hasValue(process.env.STRIPE_SECRET_KEY)) missingEnvVars.push("STRIPE_SECRET_KEY");
  if (!hasValue(process.env.STRIPE_PUBLIC_KEY) && !hasValue(process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY) && !hasValue(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)) {
    missingEnvVars.push("STRIPE_PUBLIC_KEY or NEXT_PUBLIC_STRIPE_PUBLIC_KEY or NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");
  }
  if (!hasValue(process.env.STRIPE_WEBHOOK_SECRET)) missingEnvVars.push("STRIPE_WEBHOOK_SECRET");

  if (!hasStrongAccessCode(process.env.FC_ACCESS_CODE)) missingEnvVars.push("FC_ACCESS_CODE (strong non-default value)");
  if (!hasStrongAccessCode(process.env.DRIVER_ACCESS_CODE)) missingEnvVars.push("DRIVER_ACCESS_CODE (strong non-default value)");

  const supabaseReady = hasValue(process.env.NEXT_PUBLIC_SUPABASE_URL) && hasValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) && hasValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const stripeReady = hasValue(process.env.STRIPE_SECRET_KEY) && (hasValue(process.env.STRIPE_PUBLIC_KEY) || hasValue(process.env.NEXT_PUBLIC_STRIPE_PUBLIC_KEY) || hasValue(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)) && hasValue(process.env.STRIPE_WEBHOOK_SECRET);
  const authReady = hasStrongAccessCode(process.env.FC_ACCESS_CODE) && hasStrongAccessCode(process.env.DRIVER_ACCESS_CODE);

  const deploymentMode: DeploymentMode = process.env.VERCEL_ENV === "production"
    ? "production"
    : process.env.VERCEL_ENV === "preview"
      ? "preview"
      : "local";
  const localFallbackEnabled = !supabaseReady;
  const persistenceReady = supabaseReady;
  const paymentsReady = stripeReady || localFallbackEnabled;
  const driverWorkflowReady = authReady || deploymentMode !== "production";

  const blockers: string[] = [];
  const warnings: string[] = [];

  if (deploymentMode === "production" && !supabaseReady) {
    blockers.push("Production pilot is blocked until Supabase is configured.");
  }

  if (deploymentMode === "production" && !stripeReady) {
    blockers.push("Production checkout is not ready until Stripe is configured.");
  }

  if (!authReady) {
    warnings.push("Pilot passcodes are not fully configured; local fallback access remains available.");
  }

  if (localFallbackEnabled) {
    warnings.push("Supabase is unavailable, so the pilot is functioning in local fallback mode.");
  }

  const functioningPilotReady = blockers.length === 0 && (persistenceReady || localFallbackEnabled) && paymentsReady && driverWorkflowReady;
  const nextAction = blockers.length
    ? "Fix the production blockers before taking live orders."
    : !persistenceReady
      ? "Use local fallback for walkthroughs, then add Supabase service-role env vars for persistent orders."
      : !stripeReady
        ? "Supabase persistence is ready; add Stripe keys and webhook secret for real payment completion."
        : !authReady
          ? "Add FC and driver access codes before sharing the pilot beyond localhost."
          : "The pilot is ready for an end-to-end paid-order rehearsal.";

  const status: RuntimeConfig["status"] = blockers.length > 0 ? "error" : warnings.length > 0 ? "warning" : "ok";

  return {
    deploymentMode,
    supabaseReady,
    stripeReady,
    authReady,
    functioningPilotReady,
    persistenceReady,
    paymentsReady,
    driverWorkflowReady,
    localFallbackEnabled,
    missingEnvVars,
    blockers,
    warnings,
    nextAction,
    status,
  };
}
