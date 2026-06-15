import assert from 'node:assert/strict';
import { getRuntimeConfig } from '../src/lib/runtime-config';
import { buildRequestOrder, progressStatus } from '../src/lib/order-actions';
import { estimateDeliveryFee, isLikelyServiceArea, nextStatuses } from '../src/lib/local-delivery';

const config = getRuntimeConfig();

assert.ok(typeof config.deploymentMode === 'string');
assert.ok(typeof config.supabaseReady === 'boolean');
assert.ok(typeof config.stripeReady === 'boolean');
assert.ok(typeof config.authReady === 'boolean');
assert.ok(typeof config.demoMode === 'boolean');
assert.ok(Array.isArray(config.missingEnvVars));
assert.ok(Array.isArray(config.blockers));
assert.ok(Array.isArray(config.warnings));

assert.equal(estimateDeliveryFee('TN1 1AA', false), 599);
assert.equal(estimateDeliveryFee('TN1 1AA', true), 799);
assert.equal(estimateDeliveryFee('ME14 1AA', false), 899);

assert.equal(isLikelyServiceArea('TN1 1AA'), true);
assert.equal(isLikelyServiceArea('TN10 3AA'), true);
assert.equal(isLikelyServiceArea('ME14 1AA'), false);

assert.equal(nextStatuses.paid, 'assigned');
assert.equal(progressStatus('assigned'), 'accepted');
assert.equal(progressStatus('delivered'), 'completed');

const restrictedOrder = buildRequestOrder({
  customerName: 'Smoke Tester',
  customerPhone: '07000 000000',
  pickupHint: 'Local shop',
  dropoffAddress: 'Demo address',
  postcode: 'TN1 1AA',
  items: [{ name: 'Bottle of wine', quantity: 1, ageRestricted: true }],
});
assert.equal(restrictedOrder.ageCheckRequired, true);
assert.equal(restrictedOrder.estimatedFeePence, 799);

const envKeys = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STRIPE_SECRET_KEY',
  'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'FC_ACCESS_CODE',
  'DRIVER_ACCESS_CODE',
] as const;
const previousEnv = new Map(envKeys.map((key) => [key, process.env[key]]));
for (const key of envKeys) delete process.env[key];
const missingConfig = getRuntimeConfig();
assert.equal(missingConfig.supabaseReady, false);
assert.equal(missingConfig.stripeReady, false);
assert.equal(missingConfig.demoMode, true);
assert.ok(missingConfig.missingEnvVars.length >= 6);
for (const [key, value] of previousEnv) {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

console.log('Pilot-ready smoke test passed:', {
  deploymentMode: config.deploymentMode,
  demoMode: config.demoMode,
  supabaseReady: config.supabaseReady,
  stripeReady: config.stripeReady,
  authReady: config.authReady,
  missingEnvVars: config.missingEnvVars,
  blockers: config.blockers,
  warnings: config.warnings,
});
