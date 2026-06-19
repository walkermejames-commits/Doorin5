import { completeLocalFallbackPayment } from "../../../../lib/api/complete-payment";
import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../lib/http";
import { markPaymentComplete } from "../../../../lib/order-repository";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  if (isLocalFallbackMode()) {
    return jsonOk({ mode: "local_fallback", ...completeLocalFallbackPayment(body) }, { status: 201 });
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY ?? "";
  const allowStripeTestCompletion = stripeKey.startsWith("sk_test_") || process.env.ALLOW_TEST_PAYMENT_COMPLETION === "true";
  if (!allowStripeTestCompletion) {
    return jsonError("Test payment completion is disabled when Supabase is live. Use Stripe Checkout and the Stripe webhook as the payment source of truth.", 409);
  }

  if (!body.orderId) {
    return jsonError("orderId is required.");
  }

  try {
    const order = await markPaymentComplete(body.orderId, body.quoteId ?? null, {
      sessionId: body.providerSessionId ?? `stripe_test_${body.orderId}`,
      providerPaymentId: body.providerPaymentId ?? null,
      source: "manual_stripe_test_completion",
    });
    return jsonOk({ mode: "stripe_test", order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Test payment could not be completed.";
    return jsonError(message, 500);
  }
}
