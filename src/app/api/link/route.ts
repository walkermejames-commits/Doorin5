import { createLinkResponse } from "../../../lib/api/create-link";
import { jsonError, jsonOk } from "../../../lib/http";
import { requirePilotRole } from "../../../lib/pilot-auth";

export async function POST(request: Request) {
  const unauthorized = await requirePilotRole(["fc", "pilot"]);
  if (unauthorized) return unauthorized;
  const body = await request.json().catch(() => ({}));
  try {
    return jsonOk(await createLinkResponse(body), { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Customer link could not be created.", 500);
  }
}
