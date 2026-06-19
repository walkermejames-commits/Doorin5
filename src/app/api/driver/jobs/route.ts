import { listLocalFallbackOrders } from "../../../../lib/local-fallback-store";
import { getDriverDashboardRows } from "../../../../lib/local-fallback-dashboard";
import { jsonError, jsonOk } from "../../../../lib/http";
import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { listDriverJobs, listDriverProfiles } from "../../../../lib/order-repository";
import { requirePilotRole } from "../../../../lib/pilot-auth";

export async function GET(request: Request) {
  const unauthorized = await requirePilotRole(["driver", "fc", "pilot"]);
  if (unauthorized) return unauthorized;
  if (isLocalFallbackMode()) {
    const driverVisibleOrders = listLocalFallbackOrders().filter(
      (order) => order.paymentStatus === "paid" && ["assigned", "accepted", "shopping", "collected", "en_route", "delivered"].includes(order.status)
    );
    return jsonOk({
      mode: "local_fallback",
      orders: driverVisibleOrders,
      dashboard: getDriverDashboardRows(),
    });
  }

  try {
    const url = new URL(request.url);
    const driverId = url.searchParams.get("driverId") ?? undefined;
    const [orders, drivers] = await Promise.all([listDriverJobs(driverId), listDriverProfiles()]);
    return jsonOk({ mode: "supabase", orders, drivers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Supabase error";
    return jsonError(message, 500);
  }
}
