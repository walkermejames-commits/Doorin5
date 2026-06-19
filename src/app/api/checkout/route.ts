import { createLocalFallbackCheckoutSession } from "../../../lib/checkout";
import { jsonError, jsonOk } from "../../../lib/http";
import { findLocalFallbackOrder, findLocalFallbackQuote } from "../../../lib/local-fallback-store";
import { getOrderById } from "../../../lib/order-repository";
import { getRuntimeConfig } from "../../../lib/runtime-config";
import { buildCheckoutBreakdown } from "../../../lib/stripe-checkout";
import { getStripeClient } from "../../../lib/stripe-server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!orderId) return jsonError("orderId is required.");

  const config = getRuntimeConfig();

  try {
    const order = config.supabaseReady ? await getOrderById(orderId) : findLocalFallbackOrder(orderId);
    if (order.paymentStatus === "paid") return jsonError("This order has already been paid.", 409);

    const quote = order.quote ?? (!config.supabaseReady ? findLocalFallbackQuote(order.id) : null);
    const breakdown = buildCheckoutBreakdown(order, quote);
    if (breakdown.amountTotalPence < 50) return jsonError("Checkout total is below Stripe's minimum payment amount.", 400);

    const allowTestCompletion = process.env.ALLOW_TEST_PAYMENT_COMPLETION === "true";
    if (config.supabaseReady && !config.stripeReady && !allowTestCompletion) {
      return jsonError("Persistent orders require configured Stripe Checkout. Set Stripe test keys or explicitly enable test payment completion.", 503);
    }

    if (config.stripeReady && config.supabaseReady) {
      const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin).replace(/\/$/, "");
      const session = await getStripeClient().checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        line_items: breakdown.lineItems,
        metadata: {
          orderId: order.id,
          quoteId: breakdown.quoteId ?? "",
          expectedAmountPence: String(breakdown.amountTotalPence),
          source: breakdown.source,
        },
        customer_email: order.customerEmail,
        success_url: `${appUrl}/track/${order.id}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/quote/${order.id}?checkout=cancelled`,
      });

      return jsonOk(
        {
          provider: "stripe",
          mode: process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? "stripe_test" : "stripe_live",
          sessionId: session.id,
          checkoutUrl: session.url,
          orderId: order.id,
          quoteId: breakdown.quoteId,
          amountTotalPence: breakdown.amountTotalPence,
          currency: "gbp",
          status: session.status,
          createdAt: new Date().toISOString(),
        },
        { status: 201 }
      );
    }

    return jsonOk(
      {
        ...createLocalFallbackCheckoutSession(order, quote),
        amountTotalPence: breakdown.amountTotalPence,
        provider: "local_fallback",
        quoteId: breakdown.quoteId,
        mode: "local_fallback",
        checkoutUrl: null,
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout could not be created.";
    return jsonError(message, message.toLowerCase().includes("found") ? 404 : 400);
  }
}
