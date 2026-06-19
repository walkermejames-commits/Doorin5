import type Stripe from "stripe";
import type { DeliveryOrder, DeliveryQuote } from "./local-delivery";

export type CheckoutBreakdown = {
  lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
  amountTotalPence: number;
  quoteId: string | null;
  source: "accepted_fc_quote" | "priced_catalogue_basket";
};

export function buildCheckoutBreakdown(order: DeliveryOrder, quote?: DeliveryQuote | null): CheckoutBreakdown {
  const acceptedQuote = quote?.quoteStatus === "accepted" ? quote : null;
  if (acceptedQuote) {
    const lineItems = [
      checkoutLine("Shop goods at confirmed RRP", acceptedQuote.itemEstimatePence),
      checkoutLine("Doorin5 goods markup / service", acceptedQuote.serviceFeePence),
      checkoutLine("Doorin5 delivery fee", acceptedQuote.deliveryFeePence),
    ].filter((item): item is Stripe.Checkout.SessionCreateParams.LineItem => Boolean(item));

    return {
      lineItems,
      amountTotalPence: acceptedQuote.totalPence,
      quoteId: acceptedQuote.id,
      source: "accepted_fc_quote",
    };
  }

  if (!order.pricingReady || !order.customerTotalPence) {
    throw new Error("An accepted FC quote or a fully priced catalogue basket is required before checkout.");
  }

  const goodsLines = order.items.map((item) => {
    if (!item.sellPricePence || item.sellPricePence < 1) {
      throw new Error(`Item ${item.name} does not have a final customer price.`);
    }
    return {
      price_data: {
        currency: "gbp",
        product_data: {
          name: item.name,
          description: `RRP £${((item.rrpPence ?? 0) / 100).toFixed(2)} + ${item.markupPercent ?? 20}% Doorin5 markup`,
        },
        unit_amount: item.sellPricePence,
      },
      quantity: item.quantity,
    } satisfies Stripe.Checkout.SessionCreateParams.LineItem;
  });

  const lineItems = [
    ...goodsLines,
    checkoutLine("Doorin5 delivery fee", order.deliveryFeePence ?? order.estimatedFeePence),
    checkoutLine("Restricted-item ID check", order.idCheckFeePence ?? 0),
  ].filter((item): item is Stripe.Checkout.SessionCreateParams.LineItem => Boolean(item));

  const calculatedTotal = totalLineItems(lineItems);
  if (calculatedTotal !== order.customerTotalPence) {
    throw new Error(`Checkout total mismatch: expected ${order.customerTotalPence}p, calculated ${calculatedTotal}p.`);
  }

  return {
    lineItems,
    amountTotalPence: calculatedTotal,
    quoteId: null,
    source: "priced_catalogue_basket",
  };
}
function checkoutLine(name: string, amountPence: number): Stripe.Checkout.SessionCreateParams.LineItem | null {
  if (!amountPence || amountPence < 1) return null;
  return {
    price_data: {
      currency: "gbp",
      product_data: { name },
      unit_amount: Math.round(amountPence),
    },
    quantity: 1,
  };
}

function totalLineItems(items: Stripe.Checkout.SessionCreateParams.LineItem[]) {
  return items.reduce((total, item) => {
    const unitAmount = "price_data" in item && item.price_data ? item.price_data.unit_amount ?? 0 : 0;
    return total + unitAmount * (item.quantity ?? 1);
  }, 0);
}
