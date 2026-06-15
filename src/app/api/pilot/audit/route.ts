import { jsonOk } from "../../../../lib/http";
import { getPilotAudit } from "../../../../lib/pilot-audit";

export async function GET() {
  const audit = await getPilotAudit();
  return jsonOk(audit);
}
