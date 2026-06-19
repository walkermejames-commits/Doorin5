import { assignLocalFallbackDriver } from "../../../lib/api/assign-driver";
import { isLocalFallbackMode } from "../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../lib/http";
import { findLocalFallbackOrder, saveLocalFallbackOrder } from "../../../lib/local-fallback-store";
import { assignDriverToOrder } from "../../../lib/order-repository";
import { requirePilotRole } from "../../../lib/pilot-auth";

export async function POST(request: Request) {
  const unauthorized = await requirePilotRole(["fc", "pilot"]);
  if (unauthorized) return unauthorized;
  const body = await request.json().catch(() => ({}));

  try {
    if (isLocalFallbackMode()) {
      const order = findLocalFallbackOrder(body.orderId);
      if (order.status !== "paid" || order.paymentStatus !== "paid") {
        return jsonError("Only paid orders can be assigned to a driver.", 400);
      }
      const result = assignLocalFallbackDriver(body);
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
