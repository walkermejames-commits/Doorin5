import { jsonOk } from "../../../../lib/http";
import { getPilotAudit } from "../../../../lib/pilot-audit";

export async function GET() {
  return jsonOk(getPilotAudit());
}
