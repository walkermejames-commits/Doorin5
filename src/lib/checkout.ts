import { DeliveryOrder, DeliveryQuote } from "./local-delivery";

export type MockCheckoutSession = {
  id: string;
  orderId: string;
  provider: "local_fallback";
  amountTotalPence: number;
  currency: "gbp";
  status: "open" | "paid";
  url: string;
  createdAt: string;
};

export function createMockCheckoutSession(order: DeliveryOrder, quote?: DeliveryQuote | null): MockCheckoutSession {
  return {
    id: `local_fallback_checkout_${order.id}`,
    orderId: order.id,
    provider: "local_fallback",
    amountTotalPence: quote?.totalPence ?? order.quote?.totalPence ?? order.estimatedFeePence,
    currency: "gbp",
    status: "open",
    url: `/track/${order.id}?checkout=local_fallback`,
    createdAt: new Date().toISOString(),
  };
}
