import { buildDraftOrder, validateOrderInput } from "../../../lib/order-actions";
import { jsonError, jsonOk } from "../../../lib/http";
import { isLocalFallbackMode } from "../../../lib/local-fallback";
import { saveLocalFallbackOrder } from "../../../lib/local-fallback-store";
import { createOrderWithItems } from "../../../lib/order-repository";
import { consumeCustomerLink, validateCustomerLinkToken } from "../../../lib/delivery-link-repository";

export async function POST(request: Request) {
  const body = await request.json();
  const errors = validateOrderInput(body);

  if (errors.length > 0) {
    return jsonError("Order could not be created.", 400, errors);
  }

  if (isLocalFallbackMode()) {
    const order = saveLocalFallbackOrder(buildDraftOrder(body));
    return jsonOk({ mode: "local_fallback", order }, { status: 201 });
  }

  try {
    const linkId = body.customerLinkToken ? await validateCustomerLinkToken(String(body.customerLinkToken)) : null;
    const order = await createOrderWithItems(body);
    if (linkId) await consumeCustomerLink(linkId, order.id);
    return jsonOk({ mode: "supabase", order }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Supabase error.";
    return jsonError(`Order could not be persisted in Supabase: ${message}`, 500);
  }
}
