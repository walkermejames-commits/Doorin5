import assert from "node:assert/strict";
import type Stripe from "stripe";
import { POST as createOrder } from "../src/app/api/orders/route";
import { POST as createCheckout } from "../src/app/api/checkout/route";
import { POST as completeTestPayment } from "../src/app/api/payments/complete-test/route";
import { POST as dispatchOrder } from "../src/app/api/dispatch/route";
import { POST as progressDriver } from "../src/app/api/driver/progress/route";
import { POST as completeDelivery } from "../src/app/api/driver/complete/route";
import { POST as updateQuote } from "../src/app/api/quotes/[orderId]/route";
import { calculateBasketTotals } from "../src/lib/basket-pricing";
import { findLocalFallbackOrder, listLocalCompletionRecords } from "../src/lib/local-fallback-store";
import { buildCheckoutBreakdown } from "../src/lib/stripe-checkout";
import { handleStripePaymentEvent } from "../src/lib/stripe-webhook";

const environmentKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "STRIPE_SECRET_KEY",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "STRIPE_WEBHOOK_SECRET",
] as const;

async function main() {
  const previous = new Map(environmentKeys.map((key) => [key, process.env[key]]));
  for (const key of environmentKeys) delete process.env[key];

  try {
    testProductPricing();
    const orderId = await testOrderCreationAndCheckout();
    await testCustomQuoteCheckout();
    await testDriverLifecycle(orderId);
    await testWebhookFulfilment();
    console.log("Paid journey tests passed: pricing, order creation, checkout, webhook, driver status, completion.");
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

async function testCustomQuoteCheckout() {
  const created = await createOrder(jsonRequest("http://localhost/api/orders", {
    customerName: "Custom Quote Tester",
    customerPhone: "07000 111111",
    customerEmail: "custom@example.com",
    pickupHint: "Closest open pharmacy",
    dropoffAddress: "The Pantiles, Tunbridge Wells",
    postcode: "TN1 1AA",
    items: [{ name: "A specific custom item", quantity: 1 }],
  }));
  const createdEnvelope = await created.json();
  const orderId = createdEnvelope.data.order.id as string;
  assert.equal(createdEnvelope.data.order.pricingReady, false);

  const sent = await updateQuote(jsonRequest(`http://localhost/api/quotes/${orderId}`, {
    action: "send",
    itemEstimatePence: 1200,
    deliveryFeePence: 599,
    serviceFeePence: 240,
  }), { params: Promise.resolve({ orderId }) });
  assert.equal(sent.status, 200);
  assert.equal(findLocalFallbackOrder(orderId).status, "quote_sent");

  const accepted = await updateQuote(jsonRequest(`http://localhost/api/quotes/${orderId}`, { action: "accept" }), {
    params: Promise.resolve({ orderId }),
  });
  assert.equal(accepted.status, 200);
  assert.equal(findLocalFallbackOrder(orderId).status, "payment_pending");
  assert.equal(findLocalFallbackOrder(orderId).paymentStatus, "pending");

  const checkout = await createCheckout(jsonRequest("http://localhost/api/checkout", { orderId }));
  const checkoutEnvelope = await checkout.json();
  assert.equal(checkout.status, 201);
  assert.equal(checkoutEnvelope.data.provider, "local_fallback");
  assert.equal(checkoutEnvelope.data.amountTotalPence, 2039);
  assert.equal(findLocalFallbackOrder(orderId).paymentStatus, "pending");

  const completed = await completeTestPayment(jsonRequest("http://localhost/api/payments/complete-test", {
    orderId,
    providerSessionId: checkoutEnvelope.data.id,
  }));
  assert.equal(completed.status, 201);
  assert.equal(findLocalFallbackOrder(orderId).status, "paid");
  assert.equal(findLocalFallbackOrder(orderId).paymentStatus, "paid");
}

function testProductPricing() {
  const totals = calculateBasketTotals(
    [
      { productId: "milk-1l-semi", quantity: 2 },
      { productId: "bread-white-800g", quantity: 1 },
    ],
    { postcode: "TN1 1AA" }
  );
  assert.equal(totals.goodsSubtotalRrpPence, 335);
  assert.equal(totals.goodsMarkupPence, 67);
  assert.equal(totals.goodsSellTotalPence, 402);
  assert.equal(totals.deliveryFeePence, 599);
  assert.equal(totals.customerTotalPence, 1001);
  assert.equal(totals.pricingReady, true);
}

async function testOrderCreationAndCheckout() {
  const response = await createOrder(jsonRequest("http://localhost/api/orders", {
    customerName: "Paid Journey Tester",
    customerPhone: "07000 000000",
    customerEmail: "tester@example.com",
    pickupHint: "Tunbridge Wells pilot shop",
    dropoffAddress: "The Pantiles, Tunbridge Wells",
    postcode: "TN1 1AA",
    items: [
      { productId: "milk-1l-semi", name: "Semi-skimmed milk 1L", quantity: 2 },
      { productId: "bread-white-800g", name: "White bread 800g sliced", quantity: 1 },
    ],
  }));
  const envelope = await response.json();
  assert.equal(response.status, 201);
  assert.equal(envelope.data.order.status, "payment_pending");
  assert.equal(envelope.data.order.paymentStatus, "pending");
  assert.equal(envelope.data.order.customerTotalPence, 1001);

  const breakdown = buildCheckoutBreakdown(envelope.data.order, null);
  assert.equal(breakdown.amountTotalPence, 1001);
  assert.equal(breakdown.source, "priced_catalogue_basket");

  const checkout = await createCheckout(jsonRequest("http://localhost/api/checkout", { orderId: envelope.data.order.id }));
  const checkoutEnvelope = await checkout.json();
  assert.equal(checkout.status, 201);
  assert.equal(checkoutEnvelope.data.provider, "local_fallback");
  assert.equal(checkoutEnvelope.data.amountTotalPence, 1001);

  const payment = await completeTestPayment(jsonRequest("http://localhost/api/payments/complete-test", {
    orderId: envelope.data.order.id,
    providerSessionId: checkoutEnvelope.data.id,
  }));
  assert.equal(payment.status, 201);
  assert.equal(findLocalFallbackOrder(envelope.data.order.id).paymentStatus, "paid");
  assert.equal(findLocalFallbackOrder(envelope.data.order.id).status, "paid");
  return envelope.data.order.id as string;
}

async function testDriverLifecycle(orderId: string) {
  const dispatched = await dispatchOrder(jsonRequest("http://localhost/api/dispatch", { orderId }));
  assert.equal(dispatched.status, 201);
  assert.equal(findLocalFallbackOrder(orderId).status, "assigned");

  for (const expected of ["accepted", "shopping", "collected", "en_route", "delivered"]) {
    const current = findLocalFallbackOrder(orderId);
    const response = await progressDriver(jsonRequest("http://localhost/api/driver/progress", { orderId, status: current.status }));
    assert.equal(response.status, 200);
    assert.equal(findLocalFallbackOrder(orderId).status, expected);
  }

  const completed = await completeDelivery(jsonRequest("http://localhost/api/driver/complete", {
    orderId,
    proofNote: "Handed to the named customer.",
    recipientConfirmed: true,
  }));
  const completedEnvelope = await completed.json();
  assert.equal(completed.status, 201);
  assert.equal(completedEnvelope.data.order.status, "completed");
  assert.ok(listLocalCompletionRecords().some((record) => record.orderId === orderId));
}

async function testWebhookFulfilment() {
  const marked: Array<{ orderId: string; details: Record<string, unknown> }> = [];
  const event = {
    id: "evt_test_paid",
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_paid",
        payment_status: "paid",
        amount_total: 1001,
        currency: "gbp",
        payment_intent: "pi_test_paid",
        metadata: { orderId: "order-webhook-test", quoteId: "", expectedAmountPence: "1001" },
      },
    },
  } as unknown as Stripe.Event;

  const result = await handleStripePaymentEvent(event, async (orderId, _quoteId, details) => {
    marked.push({ orderId, details });
  });
  assert.equal(result.handled, true);
  assert.equal(marked[0].orderId, "order-webhook-test");
  assert.equal(marked[0].details.amountTotal, 1001);
}

function jsonRequest(url: string, body: unknown) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
