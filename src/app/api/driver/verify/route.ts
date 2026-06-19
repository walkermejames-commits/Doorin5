import { buildAgeCheck, validateAgeCheck } from "../../../../lib/age-check";
import { isLocalFallbackMode } from "../../../../lib/local-fallback";
import { jsonError, jsonOk } from "../../../../lib/http";
import { saveAgeCheckInSupabase } from "../../../../lib/order-repository";
import { requirePilotRole } from "../../../../lib/pilot-auth";

export async function POST(request: Request) {
  const unauthorized = await requirePilotRole(["driver", "pilot"]);
  if (unauthorized) return unauthorized;
  const body = await request.json();
  const errors = validateAgeCheck(body);

  if (errors.length > 0) {
    return jsonError("Verification could not be saved.", 400, errors);
  }

  const ageCheck = buildAgeCheck(body);

  if (isLocalFallbackMode()) {
    return jsonOk({ mode: "local_fallback", label: "test ID check", ...ageCheck }, { status: 201 });
  }

  try {
    await saveAgeCheckInSupabase({
      orderId: ageCheck.orderId,
      checked: ageCheck.checked,
      checkedBy: ageCheck.checkedBy,
      checkNote: ageCheck.checkNote ?? undefined,
    });
    return jsonOk({ mode: "supabase", ...ageCheck }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Verification could not be saved.";
    return jsonError(message, 500);
  }
}
