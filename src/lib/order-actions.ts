import { DeliveryOrder, OrderStatus, estimateDeliveryFee, isLikelyServiceArea, nextStatuses } from "./local-delivery";
import { calculateBasketTotals } from "./basket-pricing";
import { getProductById } from "./product-catalog";

export type CreateOrderInput = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pickupHint: string;
  pickupAddress?: string;
  dropoffAddress: string;
  postcode: string;
  urgency?: string;
  notes?: string;
  items: Array<{
    productId?: string;
    name: string;
    quantity: number;
    notes?: string;
    ageRestricted?: boolean;
    rrpPence?: number;
    markupPercent?: number;
  }>;
  customerLinkToken?: string;
};

export function validateOrderInput(input: CreateOrderInput) {
  const errors: string[] = [];
  if (!input.customerName?.trim()) errors.push("Customer name is required.");
  if (!input.customerPhone?.trim()) errors.push("Customer phone is required.");
  if (input.customerPhone?.trim() && input.customerPhone.replace(/\D/g, "").length < 10) errors.push("Customer phone looks too short.");
  if (!input.pickupHint?.trim() && !input.pickupAddress?.trim()) errors.push("Pickup details are required.");
  if (!input.dropoffAddress?.trim()) errors.push("Dropoff address is required.");
  if (!input.postcode?.trim()) errors.push("Postcode is required.");
  if (input.postcode?.trim() && !isLikelyServiceArea(input.postcode)) errors.push("Postcode is outside the first pilot service area.");
  if (!input.items?.length) errors.push("At least one item is required.");
  for (const item of input.items ?? []) {
    if (!item.name?.trim() && !item.productId) errors.push("Each item needs a name or catalogue product.");
    if (item.productId && !getProductById(item.productId)) errors.push(`Unknown catalogue product: ${item.productId}.`);
    if (!Number.isFinite(item.quantity) || item.quantity < 1) errors.push("Each item needs a valid quantity.");
  }
  return errors;
}

export function buildRequestOrder(input: CreateOrderInput): DeliveryOrder {
  const basket = calculateBasketTotals(
    input.items.map((item) => ({
      productId: item.productId,
      customItemName: item.name,
      quantity: item.quantity,
      rrpPence: item.productId ? undefined : item.rrpPence,
      markupPercent: item.markupPercent,
      ageRestricted: item.ageRestricted,
    })),
    { postcode: input.postcode }
  );
  const ageCheckRequired = basket.hasRestrictedItems;
  const now = new Date().toISOString();
  const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerEmail: input.customerEmail?.trim() || undefined,
    pickupHint: input.pickupHint.trim(),
    pickupAddress: input.pickupAddress?.trim() || undefined,
    dropoffAddress: input.dropoffAddress.trim(),
    postcode: input.postcode.trim().toUpperCase(),
    dropoffPostcode: input.postcode.trim().toUpperCase(),
    urgency: input.urgency?.trim() || "ASAP",
    notes: input.notes?.trim(),
    items: basket.pricedItems.map((item, index) => ({
      ...item,
      notes: input.items[index]?.notes?.trim(),
    })),
    status: basket.pricingReady ? "payment_pending" : "request_submitted",
    paymentStatus: basket.pricingReady ? "pending" : "unpaid",
    estimatedFeePence: basket.deliveryFeePence + basket.idCheckFeePence,
    goodsSubtotalRrpPence: basket.goodsSubtotalRrpPence,
    goodsMarkupPence: basket.goodsMarkupPence,
    goodsSellTotalPence: basket.goodsSellTotalPence,
    deliveryFeePence: basket.deliveryFeePence,
    idCheckFeePence: basket.idCheckFeePence,
    customerTotalPence: basket.customerTotalPence,
    shopFloatRequiredPence: basket.shopFloatRequiredPence,
    estimatedGrossProfitPence: basket.estimatedGrossProfitPence,
    pricingReady: basket.pricingReady,
    ageCheckRequired,
    createdAt: now,
    updatedAt: now,
    quote: null,
  };
}

export const buildDraftOrder = buildRequestOrder;

export function progressStatus(status: OrderStatus) {
  return nextStatuses[status] ?? status;
}
