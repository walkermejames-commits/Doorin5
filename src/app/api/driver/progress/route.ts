import { buildStatusEvent } from "../../../../lib/status-events";
import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { progressStatus } from "../../../../lib/order-actions";
import { jsonError, jsonOk } from "../../../../lib/http";
import { progressOrderInSupabase } from "../../../../lib/order-repository";
import { findLocalFallbackOrder, updateLocalFallbackOrder } from "../../../../lib/local-fallback-store";
import { requirePilotRole } from "../../../../lib/pilot-auth";

export async function POST(request: Request) {
  const unauthorized = await requirePilotRole(["driver", "pilot"]);
  if (unauthorized) return unauthorized;
  const body = await request.json();

  if (!body.orderId || !body.status) {
    return jsonError("orderId and status are required.");
  }

  if (isLocalFallbackMode()) {
    const current = findLocalFallbackOrder(body.orderId);
    const nextStatus = progressStatus(current.status);
    const event = buildStatusEvent(body.orderId, current.status);
    const order = updateLocalFallbackOrder(body.orderId, { status: nextStatus });

    return jsonOk({
      mode: "local_fallback",
      orderId: body.orderId,
      status: nextStatus,
      order,
      event,
    });
  }

  try {
    const order = await progressOrderInSupabase({ orderId: body.orderId, actor: "driver" });
    return jsonOk({ mode: "supabase", orderId: order.id, status: order.status, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update status.";
    return jsonError(message, 400);
  }
}
