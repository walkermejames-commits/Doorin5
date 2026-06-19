import type Stripe from "stripe";
import { getStripeClient } from "../../../../lib/stripe-server";
import { handleStripePaymentEvent } from "../../../../lib/stripe-webhook";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret || !process.env.STRIPE_SECRET_KEY) {
    return Response.json({ ok: false, error: "Stripe webhook is not configured." }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;

  try {
    event = getStripeClient().webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid Stripe signature.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }

  try {
    const result = await handleStripePaymentEvent(event);
    return Response.json({ ok: true, received: true, ...result }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook update failed.";
    return Response.json({ ok: false, received: true, error: message }, { status: 500 });
  }
}
