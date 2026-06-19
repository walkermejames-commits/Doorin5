import { getProductById } from './product-catalog';
import { estimateDeliveryFee } from './local-delivery';

export interface BasketItem {
  productId?: string;
  customItemName?: string;
  name?: string;
  quantity: number;
  rrpPence?: number; // for custom items
  markupPercent?: number;
  ageRestricted?: boolean;
}

export interface PricedBasketItem {
  productId?: string;
  name: string;
  quantity: number;
  rrpPence: number;
  sellPricePence: number;
  markupPercent: number;
  lineRrpTotalPence: number;
  lineSellTotalPence: number;
  ageRestricted: boolean;
}

export interface BasketTotals {
  goodsSubtotalRrpPence: number;
  goodsMarkupPence: number;
  goodsSellTotalPence: number;
  deliveryFeePence: number;
  idCheckFeePence: number;
  customerTotalPence: number;
  shopFloatRequiredPence: number;
  estimatedGrossProfitPence: number;
  warnings: string[];
  hasRestrictedItems: boolean;
  hasUnverifiedRrp: boolean;
  pricingReady: boolean;
  pricedItems: PricedBasketItem[];
}

export interface BasketOptions {
  postcode: string;
  isWiderArea?: boolean;
  idCheckFeePence?: number; // default 200
}

export const DEFAULT_ID_CHECK_FEE_PENCE = 200;
export const DEFAULT_MARKUP_PERCENT = 20;

export function calculateBasketTotals(
  items: BasketItem[],
  options: BasketOptions
): BasketTotals {
  const warnings: string[] = [];
  let goodsSubtotalRrpPence = 0;
  let goodsSellTotalPence = 0;
  let hasRestrictedItems = false;
  let hasUnverifiedRrp = false;
  const pricedItems: PricedBasketItem[] = [];

  for (const item of items) {
    const quantity = Number.isFinite(item.quantity) ? Math.max(1, Math.floor(item.quantity)) : 1;
    let itemName = item.customItemName || item.name || 'Custom item';
    let itemRrp = Math.max(0, Math.round(item.rrpPence || 0));
    let markupPercent = Number.isFinite(item.markupPercent) ? Math.max(0, item.markupPercent as number) : DEFAULT_MARKUP_PERCENT;
    let itemAgeRestricted = item.ageRestricted || false;

    if (item.productId) {
      const product = getProductById(item.productId);
      if (product) {
        itemName = product.name;
        itemRrp = product.rrpPence;
        markupPercent = product.markupPercent;
        itemAgeRestricted = product.ageRestricted;
        if (product.sourceNote.includes('starter estimate')) {
          hasUnverifiedRrp = true;
          warnings.push(`Item "${product.name}" uses estimated RRP - verify before live use`);
        }
      } else {
        warnings.push(`Unknown productId: ${item.productId} - treating as custom item`);
        hasUnverifiedRrp = true;
      }
    } else if (item.customItemName) {
      if (!item.rrpPence || item.rrpPence <= 0) {
        hasUnverifiedRrp = true;
        warnings.push(`Custom item "${item.customItemName}" has no verified RRP - FC price confirmation required before checkout`);
      }
    }

    if (itemAgeRestricted) {
      hasRestrictedItems = true;
    }

    const sellPricePence = itemRrp > 0 ? itemRrp + Math.round(itemRrp * (markupPercent / 100)) : 0;
    const lineRrpTotalPence = itemRrp * quantity;
    const lineSellTotalPence = sellPricePence * quantity;
    goodsSubtotalRrpPence += lineRrpTotalPence;
    goodsSellTotalPence += lineSellTotalPence;
    pricedItems.push({
      productId: item.productId,
      name: itemName,
      quantity,
      rrpPence: itemRrp,
      sellPricePence,
      markupPercent,
      lineRrpTotalPence,
      lineSellTotalPence,
      ageRestricted: itemAgeRestricted,
    });
  }

  const goodsMarkupPence = goodsSellTotalPence - goodsSubtotalRrpPence;

  const deliveryFeePence = estimateDeliveryFee(options.postcode, options.isWiderArea || false);

  const idCheckFeePence = hasRestrictedItems 
    ? (options.idCheckFeePence || DEFAULT_ID_CHECK_FEE_PENCE) 
    : 0;

  if (hasRestrictedItems) {
    warnings.push('Order contains age-restricted item(s) - ID check required (+£2 fee)');
  }

  const customerTotalPence = goodsSellTotalPence + deliveryFeePence + idCheckFeePence;
  const shopFloatRequiredPence = goodsSubtotalRrpPence;
  const estimatedGrossProfitPence = goodsMarkupPence + deliveryFeePence + idCheckFeePence;

  if (goodsSubtotalRrpPence === 0) {
    warnings.push('Basket needs an FC-confirmed goods price before checkout');
  }

  const pricingReady = pricedItems.length > 0 && pricedItems.every((item) => item.rrpPence > 0 && item.sellPricePence > 0);

  return {
    goodsSubtotalRrpPence,
    goodsMarkupPence,
    goodsSellTotalPence,
    deliveryFeePence,
    idCheckFeePence,
    customerTotalPence,
    shopFloatRequiredPence,
    estimatedGrossProfitPence,
    warnings,
    hasRestrictedItems,
    hasUnverifiedRrp,
    pricingReady,
    pricedItems,
  };
}

export function formatPence(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}
