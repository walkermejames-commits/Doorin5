import { findLocalFallbackOrder } from "../../../lib/local-fallback-store";
import { getOrderPublicSummary } from "../../../lib/order-timeline";
import { jsonOk } from "../../../lib/http";

// Deprecated compatibility endpoint. Customer-facing code uses /api/orders/[orderId].
export async function GET(request: Request) {
  const url = new URL(request.url);
  const order = findLocalFallbackOrder(url.searchParams.get("orderId") ?? "local-1001");
  return jsonOk({ mode: "local_fallback", ...getOrderPublicSummary(order) });
}
