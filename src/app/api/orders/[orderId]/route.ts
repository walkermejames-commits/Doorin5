import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../lib/http";
import { findLocalFallbackOrder } from "../../../../lib/local-fallback-store";
import { getOrderById, listOrderStatusEvents } from "../../../../lib/order-repository";
import { getOrderPublicSummary } from "../../../../lib/order-timeline";

export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;

  if (isLocalFallbackMode()) {
    return jsonOk({ mode: "local_fallback", ...getOrderPublicSummary(findLocalFallbackOrder(orderId)), statusEvents: [] });
  }

  try {
    const [order, statusEvents] = await Promise.all([getOrderById(orderId), listOrderStatusEvents(orderId)]);
    return jsonOk({ mode: "supabase", ...getOrderPublicSummary(order), statusEvents });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Order could not be found.";
    return jsonError(message, 404);
  }
}
