import { buildShareText, createSecureDeliveryLink, DeliveryLinkPayload } from "../secure-links";
import { getRuntimeConfig } from "../runtime-config";
import { createSupabaseServerClient } from "../supabase-server";

export async function createLinkResponse(input: DeliveryLinkPayload = {}) {
  const secureLink = createSecureDeliveryLink(input);
  const config = getRuntimeConfig();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  if (config.supabaseReady) {
    const supabase = createSupabaseServerClient();
    const { error } = await supabase.from("delivery_links").insert({
      order_id: input.orderId ?? null,
      token_hash: secureLink.tokenHash,
      purpose: secureLink.purpose,
      payload: input,
      expires_at: expiresAt,
    });
    if (error) throw error;
  }

  return {
    ...secureLink,
    mode: config.supabaseReady ? "supabase" : "local_fallback",
    expiresAt,
    shareText: buildShareText(secureLink.link, input.itemTitle),
  };
}
