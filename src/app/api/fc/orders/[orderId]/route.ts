import { isLocalFallbackMode } from "../../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../../lib/http";
import { findLocalFallbackOrder, updateLocalFallbackOrder } from "../../../../../lib/local-fallback-store";
import { cancelOrderByFc, startFcReview } from "../../../../../lib/order-repository";
import { requirePilotRole } from "../../../../../lib/pilot-auth";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const unauthorized = await requirePilotRole(["fc", "pilot"]);
  if (unauthorized) return unauthorized;
  const { orderId } = await params;
  const body = await request.json().catch(() => ({}));
  const action = body.action as string | undefined;

  if (isLocalFallbackMode()) {
    if (action === "start_review") return jsonOk({ mode: "local_fallback", order: updateLocalFallbackOrder(orderId, { status: "fc_reviewing" }) });
    if (action === "cancel") return jsonOk({ mode: "local_fallback", order: updateLocalFallbackOrder(orderId, { status: "cancelled" }) });
    return jsonError("Unsupported FC action.", 400);
  }

  try {
    if (action === "start_review") {
      const order = await startFcReview(orderId);
      return jsonOk({ mode: "supabase", order });
    }

    if (action === "cancel") {
      const order = await cancelOrderByFc(orderId, body.note);
      return jsonOk({ mode: "supabase", order });
    }

    return jsonError("Unsupported FC action.", 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "FC action failed.";
    return jsonError(message, 400);
  }
}
