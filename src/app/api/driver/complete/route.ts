import { buildDeliveryProof, validateDeliveryProof } from "../../../../lib/delivery-proof";
import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../lib/http";
import { findLocalFallbackOrder, saveLocalCompletionRecord, updateLocalFallbackOrder } from "../../../../lib/local-fallback-store";
import { completeDeliveryInSupabase, getOrderById, hasCompletedAgeCheck } from "../../../../lib/order-repository";
import { requirePilotRole } from "../../../../lib/pilot-auth";

export async function POST(request: Request) {
  const unauthorized = await requirePilotRole(["driver", "pilot"]);
  if (unauthorized) return unauthorized;
  const body = await request.json();
  const errors = validateDeliveryProof(body);

  if (errors.length > 0) {
    return jsonError("Completion details could not be saved.", 400, errors);
  }

  const localFallbackMode = isLocalFallbackMode();
  let ageCheckRequired = Boolean(body.ageCheckRequired);
  try {
    const order = localFallbackMode ? findLocalFallbackOrder(body.orderId) : await getOrderById(body.orderId);
    ageCheckRequired = ageCheckRequired || order.ageCheckRequired;
  } catch {
    ageCheckRequired = ageCheckRequired || Boolean(body.ageCheckRequired);
  }

  if (ageCheckRequired && !body.idChecked && !body.checked) {
    return jsonError("Restricted-item delivery requires a confirmed ID check before completion.", 400);
  }

  if (localFallbackMode) {
    const proof = buildDeliveryProof(body);
    const order = updateLocalFallbackOrder(body.orderId, { status: "completed", completedAt: new Date().toISOString() });
    const completionRecord = saveLocalCompletionRecord({
      orderId: proof.orderId,
      proofType: proof.proofType,
      proofNote: proof.proofNote,
      recipientConfirmed: proof.recipientConfirmed,
      completedAt: order.completedAt as string,
    });
    return jsonOk({ mode: "local_fallback", ...proof, completionRecord, order }, { status: 201 });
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
