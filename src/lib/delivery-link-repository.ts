import { hashDeliveryToken } from "./secure-links";
import { createSupabaseServerClient } from "./supabase-server";

export async function validateCustomerLinkToken(token: string) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("delivery_links")
    .select("id, expires_at, used_at")
    .eq("token_hash", hashDeliveryToken(token))
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Customer link is invalid.");
  if (data.used_at) throw new Error("Customer link has already been used.");
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) throw new Error("Customer link has expired.");
  return String(data.id);
}
export async function consumeCustomerLink(linkId: string, orderId: string) {
  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("delivery_links")
    .update({ order_id: orderId, used_at: new Date().toISOString() })
    .eq("id", linkId)
    .is("used_at", null);
  if (error) throw error;
}
