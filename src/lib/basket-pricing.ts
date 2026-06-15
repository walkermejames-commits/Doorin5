import { getProductById, Product } from './product-catalog';
import { estimateDeliveryFee } from './local-delivery';

export interface BasketItem {
  productId?: string;
  customItemName?: string;
  quantity: number;
  rrpPence?: number; // for custom items
  ageRestricted?: boolean;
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
}

export interface BasketOptions {
  postcode: string;
  isWiderArea?: boolean;
  idCheckFeePence?: number; // default 200
}

const DEFAULT_ID_CHECK_FEE_PENCE = 200;
const DEFAULT_MARKUP_PERCENT = 20;

export function calculateBasketTotals(
  items: BasketItem[],
  options: BasketOptions
): BasketTotals {
  const warnings: string[] = [];
  let goodsSubtotalRrpPence = 0;
  let hasRestrictedItems = false;
  let hasUnverifiedRrp = false;

  for (const item of items) {
    let itemRrp = item.rrpPence || 0;
    let itemAgeRestricted = item.ageRestricted || false;

    if (item.productId) {
      const product = getProductById(item.productId);
      if (product) {
        itemRrp = product.rrpPence;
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

    goodsSubtotalRrpPence += itemRrp * item.quantity;
  }

  const goodsMarkupPence = Math.round(goodsSubtotalRrpPence * (DEFAULT_MARKUP_PERCENT / 100));
  const goodsSellTotalPence = goodsSubtotalRrpPence + goodsMarkupPence;

  const deliveryFeePence = estimateDeliveryFee(options.postcode, options.isWiderArea || false);

  const idCheckFeePence = hasRestrictedItems 
    ? (options.idCheckFeePence || DEFAULT_ID_CHECK_FEE_PENCE) 
    : 0;

  if (hasRestrictedItems) {
    warnings.push('Order contains age-restricted item(s) - ID check required (+£2 fee)');
  }

  const customerTotalPence = goodsSubtotalRrpPence + goodsMarkupPence + deliveryFeePence + idCheckFeePence;
  const shopFloatRequiredPence = goodsSubtotalRrpPence;
  const estimatedGrossProfitPence = goodsMarkupPence + deliveryFeePence + idCheckFeePence;

  if (goodsSubtotalRrpPence === 0) {
    warnings.push('Basket is empty - add items before checkout');
  }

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
  };
}

export function formatPence(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}
