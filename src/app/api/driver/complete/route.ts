import { buildDeliveryProof, validateDeliveryProof } from "../../../../lib/delivery-proof";
import { isDemoMode } from "../../../../lib/demo-mode";
import { jsonError, jsonOk } from "../../../../lib/http";
import { findDemoOrder, updateLocalFallbackOrder } from "../../../../lib/mock-orders";
import { completeDeliveryInSupabase, getOrderById, hasCompletedAgeCheck } from "../../../../lib/order-repository";

export async function POST(request: Request) {
  const body = await request.json();
  const errors = validateDeliveryProof(body);

  if (errors.length > 0) {
    return jsonError("Completion details could not be saved.", 400, errors);
  }

  const demoMode = isDemoMode();
  let ageCheckRequired = Boolean(body.ageCheckRequired);
  try {
    const order = demoMode ? findDemoOrder(body.orderId) : await getOrderById(body.orderId);
    ageCheckRequired = ageCheckRequired || order.ageCheckRequired;
  } catch {
    ageCheckRequired = ageCheckRequired || Boolean(body.ageCheckRequired);
  }

  if (ageCheckRequired && !body.idChecked && !body.checked) {
    return jsonError("Restricted-item delivery requires a confirmed ID check before completion.", 400);
  }

  if (demoMode) {
    const proof = buildDeliveryProof(body);
    const order = updateLocalFallbackOrder(body.orderId, { status: "completed", completedAt: new Date().toISOString() });
    return jsonOk({ mode: "local_fallback", ...proof, order }, { status: 201 });
  }

  try {
    if (ageCheckRequired) {
      const checked = await hasCompletedAgeCheck(body.orderId);
      if (!checked) {
        return jsonError("Restricted-item delivery must be verified with /api/driver/verify before completion.", 400);
      }
    }
    const result = await completeDeliveryInSupabase(body);
    return jsonOk({ mode: "supabase", ...result.proof, order: result.order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Completion details could not be saved.";
    return jsonError(message, 400);
  }
}
