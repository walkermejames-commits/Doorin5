import { isDemoMode } from "../../../../lib/demo-mode";
import { jsonError, jsonOk } from "../../../../lib/http";
import { findDemoOrder } from "../../../../lib/mock-orders";
import { getOrderById, listOrderStatusEvents } from "../../../../lib/order-repository";
import { getOrderPublicSummary } from "../../../../lib/order-timeline";

export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;

  if (isDemoMode()) {
    return jsonOk({ mode: "local_fallback", ...getOrderPublicSummary(findDemoOrder(orderId)), statusEvents: [] });
  }

  try {
    const [order, statusEvents] = await Promise.all([getOrderById(orderId), listOrderStatusEvents(orderId)]);
    return jsonOk({ mode: "supabase", ...getOrderPublicSummary(order), statusEvents });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Order could not be found.";
    return jsonError(message, 404);
  }
}
