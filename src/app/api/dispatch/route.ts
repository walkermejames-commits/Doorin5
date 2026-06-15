import { assignDemoDriverResponse } from "../../../lib/api/assign-driver";
import { isDemoMode } from "../../../lib/demo-mode";
import { jsonError, jsonOk } from "../../../lib/http";
import { findDemoOrder, saveLocalFallbackOrder } from "../../../lib/mock-orders";
import { assignDriverToOrder } from "../../../lib/order-repository";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));

  try {
    if (isDemoMode()) {
      const order = findDemoOrder(body.orderId);
      if (order.status !== "paid" || !["paid", "mock_paid"].includes(order.paymentStatus ?? "unpaid")) {
        return jsonError("Only paid orders can be assigned to a driver.", 400);
      }
      const result = assignDemoDriverResponse(body);
      saveLocalFallbackOrder(result.order);
      return jsonOk({ mode: "local_fallback", ...result }, { status: 201 });
    }

    const order = await assignDriverToOrder({
      orderId: body.orderId,
      driverId: body.driverId ?? body.driver?.id,
      driverName: body.driverName ?? body.driver?.name,
    });

    return jsonOk({ mode: "supabase", order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not dispatch job.";
    return jsonError(message, 400);
  }
}
