import Stripe from "stripe";
import { createMockCheckoutSession } from "../../../lib/checkout";
import type { DeliveryQuote } from "../../../lib/local-delivery";
import { findDemoOrder, findDemoQuote } from "../../../lib/mock-orders";
import { jsonError, jsonOk } from "../../../lib/http";
import { getOrderById } from "../../../lib/order-repository";
import { getRuntimeConfig } from "../../../lib/runtime-config";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  if (!body.orderId) {
    return jsonError("orderId is required.");
  }

  let order;
  try {
    order = await getOrderById(body.orderId);
  } catch {
    order = findDemoOrder(body.orderId);
  }

  if (!order) {
    return jsonError("Order could not be found.", 404);
  }

  const quote = order.quote ?? findDemoQuote(order.id);
  const acceptedQuote = quote?.quoteStatus === "accepted" ? quote : null;
  const pilotFeeQuote: DeliveryQuote | null = acceptedQuote
    ? null
    : order.estimatedFeePence > 0
      ? {
          id: `pilot-fee-${order.id}`,
          orderId: order.id,
          itemEstimatePence: 0,
          deliveryFeePence: order.estimatedFeePence,
          serviceFeePence: 0,
          totalPence: order.estimatedFeePence,
          fcNotes: "Pilot demo delivery fee. FC can still send a detailed quote for live operations.",
          quoteStatus: "accepted",
          expiresAt: null,
          createdAt: new Date().toISOString(),
          acceptedAt: new Date().toISOString(),
        }
      : null;
  const checkoutQuote = acceptedQuote ?? pilotFeeQuote;

  if (!checkoutQuote) {
    return jsonError("A delivery fee or accepted FC quote is required before checkout.", 400);
  }

  const config = getRuntimeConfig();
  if (config.stripeReady) {
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, { apiVersion: "2024-06-20" });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        currency: "gbp",
        line_items: [
          {
            price_data: {
              currency: "gbp",
              product_data: { name: acceptedQuote ? `Doorin5 quote ${checkoutQuote.id}` : `Doorin5 delivery fee ${order.id}` },
              unit_amount: checkoutQuote.totalPence,
            },
            quantity: 1,
          },
        ],
        metadata: { orderId: order.id, quoteId: acceptedQuote ? checkoutQuote.id : "", source: acceptedQuote ? "doorin5-fc-led-quote" : "doorin5-pilot-delivery-fee" },
        success_url: `${appUrl}/track/${order.id}?checkout=success`,
        cancel_url: `${appUrl}/quote/${order.id}?checkout=cancelled`,
      });

      return jsonOk(
        {
          provider: "stripe",
          mode: process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ? "stripe_test" : "stripe",
          sessionId: session.id,
          checkoutUrl: session.url,
          orderId: order.id,
          quoteId: acceptedQuote ? checkoutQuote.id : null,
          amountTotalPence: checkoutQuote.totalPence,
          currency: "gbp",
          status: "open",
          createdAt: new Date().toISOString(),
        },
        { status: 201 }
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Stripe checkout could not be created.";
      return jsonError(message, 500);
    }
  }

  return jsonOk(
    {
      ...createMockCheckoutSession(order, quote),
      amountTotalPence: checkoutQuote.totalPence,
      provider: "local_fallback",
      quoteId: acceptedQuote ? checkoutQuote.id : null,
      mode: "local_fallback",
    },
    { status: 201 }
  );
}
