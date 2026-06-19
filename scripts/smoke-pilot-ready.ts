import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getRuntimeConfig } from '../src/lib/runtime-config';
import { buildRequestOrder, progressStatus } from '../src/lib/order-actions';
import { estimateDeliveryFee, isLikelyServiceArea, nextStatuses } from '../src/lib/local-delivery';
import { POST as checkoutPost } from '../src/app/api/checkout/route';
import { POST as completeTestPost } from '../src/app/api/payments/complete-test/route';
import { getPilotAudit } from '../src/lib/pilot-audit';
import { saveLocalFallbackOrder } from '../src/lib/local-fallback-store';

async function main() {
  const config = getRuntimeConfig();

  assert.ok(typeof config.deploymentMode === 'string');
  assert.ok(typeof config.supabaseReady === 'boolean');
  assert.ok(typeof config.stripeReady === 'boolean');
  assert.ok(typeof config.authReady === 'boolean');
  assert.ok(typeof config.functioningPilotReady === 'boolean');
  assert.ok(typeof config.persistenceReady === 'boolean');
  assert.ok(typeof config.paymentsReady === 'boolean');
  assert.ok(typeof config.driverWorkflowReady === 'boolean');
  assert.ok(typeof config.localFallbackEnabled === 'boolean');
  assert.ok(typeof config.nextAction === 'string');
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
    dropoffAddress: 'Pilot address',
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
  assert.equal(missingConfig.localFallbackEnabled, true);
  assert.ok(missingConfig.missingEnvVars.length >= 6);

  // FIX: await because getPilotAudit is now async (it calls getAvailableFulfilmentFloat)
  const audit = await getPilotAudit();
  assert.equal(typeof audit.appBoots, 'boolean');
  assert.equal(typeof audit.orderCreationReady, 'boolean');
  assert.equal(typeof audit.checkoutReady, 'boolean');
  assert.equal(typeof audit.trackingReady, 'boolean');
  assert.equal(typeof audit.restrictedItemVerificationReady, 'boolean');
  assert.equal(typeof audit.nextAction, 'string');

  for (const [key, value] of previousEnv) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  const customerFacingFiles = [
    'src/app/order/page.tsx',
    'src/app/fc/page.tsx',
    'src/app/driver/page.tsx',
    'src/app/track/[orderId]/TrackingClient.tsx',
    'src/components/HomePage.tsx',
    'src/components/PilotModePill.tsx',
    'src/components/PilotAccessGate.tsx',
  ];
  for (const file of customerFacingFiles) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!/\bmock\b/i.test(text), `${file} contains user-facing mock wording`);
    assert.ok(!/demo payment|demo checkout/i.test(text), `${file} contains old demo payment wording`);
    assert.ok(!/demo flow|demo mode/i.test(text), `${file} contains old demo-mode wording`);
  }

  const ordersRoute = readFileSync('src/app/api/orders/route.ts', 'utf8');
  assert.ok(ordersRoute.includes('Order could not be persisted in Supabase'));
  assert.ok(!ordersRoute.includes('findLocalFallbackOrder'));

  for (const key of envKeys) delete process.env[key];
  const checkoutOrder = saveLocalFallbackOrder(buildRequestOrder({
    customerName: 'Checkout Smoke Tester',
    customerPhone: '07000 000000',
    pickupHint: 'Pilot shop',
    dropoffAddress: 'The Pantiles',
    postcode: 'TN1 1AA',
    items: [{ productId: 'milk-1l-semi', name: 'Semi-skimmed milk 1L', quantity: 1 }],
  }));
  const checkoutResponse = await checkoutPost(
    new Request('http://localhost/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: checkoutOrder.id }),
    })
  );
  const checkoutJson = await checkoutResponse.json();
  assert.equal(checkoutResponse.status, 201);
  assert.equal(checkoutJson.data.provider, 'local_fallback');
  assert.equal(checkoutJson.data.mode, 'local_fallback');
  assert.ok(checkoutJson.data.amountTotalPence > 0);
  const completeTestResponse = await completeTestPost(
    new Request('http://localhost/api/payments/complete-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: checkoutOrder.id, providerSessionId: 'local_fallback_smoke' }),
    })
  );
  const completeTestJson = await completeTestResponse.json();
  assert.equal(completeTestResponse.status, 201);
  assert.equal(completeTestJson.data.mode, 'local_fallback');
  for (const [key, value] of previousEnv) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  const completeRoute = readFileSync('src/app/api/driver/complete/route.ts', 'utf8');
  assert.ok(completeRoute.includes('hasCompletedAgeCheck'));
  assert.ok(completeRoute.includes('/api/driver/verify'));

  console.log('Pilot-ready smoke test passed:', {
    deploymentMode: config.deploymentMode,
    localFallbackEnabled: config.localFallbackEnabled,
    functioningPilotReady: config.functioningPilotReady,
    supabaseReady: config.supabaseReady,
    stripeReady: config.stripeReady,
    authReady: config.authReady,
    missingEnvVars: config.missingEnvVars,
    blockers: config.blockers,
    warnings: config.warnings,
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
