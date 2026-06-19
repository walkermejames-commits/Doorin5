import { operationsSummaryResponse } from "../../../../lib/api/operations-summary";
import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../lib/http";
import { localFallbackDrivers } from "../../../../lib/local-fallback-drivers";
import { listLocalFallbackOrders } from "../../../../lib/local-fallback-store";
import { getOperationsSummary } from "../../../../lib/operations-board";
import { listDriverProfiles, listOperationalOrders } from "../../../../lib/order-repository";
import { requirePilotRole } from "../../../../lib/pilot-auth";

export async function GET() {
  const unauthorized = await requirePilotRole(["fc", "pilot"]);
  if (unauthorized) return unauthorized;
  if (isLocalFallbackMode()) {
    const summary = operationsSummaryResponse();
    const orders = listLocalFallbackOrders();
    return jsonOk({
      mode: "local_fallback",
      summary,
      orders,
      drivers: localFallbackDrivers,
      queues: buildQueues(orders),
    });
  }

  try {
    const [orders, drivers] = await Promise.all([listOperationalOrders(), listDriverProfiles()]);
    const summary = getOperationsSummary(orders, drivers);
    return jsonOk({ mode: "supabase", summary, orders, drivers, queues: buildQueues(orders) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load operations summary.";
    return jsonError(message, 500);
  }
}

function buildQueues(orders: Array<{ status: string; driverId?: string | null; driverName?: string | null }>) {
  return {
    newRequests: orders.filter((order) => ["request_submitted", "fc_reviewing"].includes(order.status)).length,
    quoteSent: orders.filter((order) => order.status === "quote_sent").length,
    paidReady: orders.filter((order) => order.status === "paid" && !order.driverId && !order.driverName).length,
    unassigned: orders.filter((order) => order.status === "paid" && !order.driverId && !order.driverName).length,
    active: orders.filter((order) => ["assigned", "accepted", "shopping", "collected", "en_route", "delivered"].includes(order.status)).length,
    completed: orders.filter((order) => order.status === "completed").length,
  };
}
