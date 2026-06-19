import { findLocalFallbackOrder, saveLocalFallbackOrder } from "../local-fallback-store";
import { completePayment } from "../payment-completion";

export function completeLocalFallbackPayment(input: { orderId?: string; providerSessionId?: string; providerPaymentId?: string }) {
  const order = findLocalFallbackOrder(input.orderId ?? "local-1001");
  const result = completePayment({
    order,
    provider: "local_fallback",
    providerSessionId: input.providerSessionId ?? `local_fallback_session_${order.id}`,
    providerPaymentId: input.providerPaymentId ?? `local_fallback_payment_${order.id}`,
    amountTotalPence: order.quote?.totalPence ?? order.customerTotalPence ?? order.estimatedFeePence,
    currency: "gbp",
  });
  saveLocalFallbackOrder({
    ...result.order,
    paymentStatus: "paid",
    status: "paid",
    updatedAt: new Date().toISOString(),
  });
  return result;
}
