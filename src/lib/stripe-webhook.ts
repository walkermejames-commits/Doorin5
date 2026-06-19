import type Stripe from "stripe";
import { markPaymentComplete } from "./order-repository";

export type MarkPaymentPaid = (
  orderId: string,
  quoteId: string | null | undefined,
  details: Record<string, unknown>
) => Promise<unknown>;

export async function handleStripePaymentEvent(event: Stripe.Event, markPaid: MarkPaymentPaid = markPaymentComplete) {
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return { handled: false, eventType: event.type };
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (event.type === "checkout.session.completed" && session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return { handled: false, eventType: event.type, reason: "payment_not_paid" };
  }

  const orderId = session.metadata?.orderId;
  if (!orderId) throw new Error("Stripe Checkout session is missing metadata.orderId.");

  const expectedAmount = Number(session.metadata?.expectedAmountPence ?? session.amount_total ?? 0);
  if (session.amount_total !== null && expectedAmount !== session.amount_total) {
    throw new Error(`Stripe Checkout metadata total does not match session amount for order ${orderId}.`);
  }

  await markPaid(orderId, session.metadata?.quoteId || null, {
    sessionId: session.id,
    amountTotal: session.amount_total,
    currency: session.currency,
    paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id,
    eventId: event.id,
    eventType: event.type,
  });

  return { handled: true, eventType: event.type, orderId };
}
