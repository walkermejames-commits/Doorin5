import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../lib/http";
import { findLocalFallbackOrder, findLocalFallbackQuote, updateLocalFallbackOrder } from "../../../../lib/local-fallback-store";
import { acceptQuoteForOrder, rejectQuoteForOrder, sendQuoteForOrder } from "../../../../lib/order-repository";
import type { DeliveryQuote } from "../../../../lib/local-delivery";
import { requirePilotRole } from "../../../../lib/pilot-auth";

export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;

  if (isLocalFallbackMode()) {
    return jsonOk({ mode: "local_fallback", order: findLocalFallbackOrder(orderId), quote: findLocalFallbackQuote(orderId) });
  }

  try {
    const { getOrderById } = await import("../../../../lib/order-repository");
    const order = await getOrderById(orderId);
    return jsonOk({ mode: "supabase", order, quote: order.quote ?? null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Quote could not be loaded.";
    return jsonError(message, 404);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const body = await request.json().catch(() => ({}));
  const action = body.action as string | undefined;
  if (action === "send") {
    const unauthorized = await requirePilotRole(["fc", "pilot"]);
    if (unauthorized) return unauthorized;
  }

  if (isLocalFallbackMode()) {
    const order = findLocalFallbackOrder(orderId);
    const quote = findLocalFallbackQuote(orderId);

    if (action === "send") {
      const itemEstimatePence = toPence(body.itemEstimatePence);
      const deliveryFeePence = toPence(body.deliveryFeePence);
      const serviceFeePence = toPence(body.serviceFeePence);
      const localQuote: DeliveryQuote = {
        id: `quote-${orderId}`,
        orderId,
        itemEstimatePence,
        deliveryFeePence,
        serviceFeePence,
        totalPence: itemEstimatePence + deliveryFeePence + serviceFeePence,
        fcNotes: body.fcNotes ?? "Pilot quote prepared by FC.",
        quoteStatus: "sent",
        expiresAt: body.expiresAt ?? new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      };
      const nextOrder = updateLocalFallbackOrder(orderId, {
        status: "quote_sent",
        paymentStatus: "unpaid",
        quote: localQuote,
        goodsSubtotalRrpPence: itemEstimatePence,
        goodsMarkupPence: serviceFeePence,
        goodsSellTotalPence: itemEstimatePence + serviceFeePence,
        deliveryFeePence,
        customerTotalPence: localQuote.totalPence,
        shopFloatRequiredPence: itemEstimatePence,
        estimatedGrossProfitPence: serviceFeePence + deliveryFeePence,
      });
      return jsonOk({ mode: "local_fallback", order: nextOrder, quote: localQuote });
    }

    if (action === "accept") {
      const acceptedQuote = quote ? { ...quote, quoteStatus: "accepted" as const, acceptedAt: new Date().toISOString() } : quote;
      const nextOrder = updateLocalFallbackOrder(orderId, { status: "payment_pending", paymentStatus: "pending", quote: acceptedQuote });
      return jsonOk({
        mode: "local_fallback",
        order: nextOrder,
        quote: acceptedQuote,
      });
    }

    if (action === "reject") {
      const rejectedQuote = quote ? { ...quote, quoteStatus: "rejected" as const, rejectedAt: new Date().toISOString() } : quote;
      const nextOrder = updateLocalFallbackOrder(orderId, { status: "quote_rejected", quote: rejectedQuote });
      return jsonOk({
        mode: "local_fallback",
        order: nextOrder,
        quote: rejectedQuote,
      });
    }

    return jsonOk({ mode: "local_fallback", order, quote });
  }

  try {
    if (action === "send") {
      const result = await sendQuoteForOrder({
        orderId,
        itemEstimatePence: toPence(body.itemEstimatePence),
        deliveryFeePence: toPence(body.deliveryFeePence),
        serviceFeePence: toPence(body.serviceFeePence),
        fcNotes: body.fcNotes,
        expiresAt: body.expiresAt,
      });
      return jsonOk({ mode: "supabase", ...result }, { status: 201 });
    }

    if (action === "accept") {
      const order = await acceptQuoteForOrder(orderId);
      return jsonOk({ mode: "supabase", order, quote: order.quote });
    }

    if (action === "reject") {
      const order = await rejectQuoteForOrder(orderId);
      return jsonOk({ mode: "supabase", order, quote: order.quote });
    }

    return jsonError("Unsupported quote action.", 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Quote action failed.";
    return jsonError(message, 400);
  }
}

function toPence(value: unknown) {
  const number = typeof value === "string" ? Number(value) : typeof value === "number" ? value : 0;
  return Math.max(0, Math.round(number));
}
