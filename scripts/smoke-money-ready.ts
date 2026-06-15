import assert from 'node:assert/strict';
import { calculateBasketTotals, BasketItem } from '../src/lib/basket-pricing';
import { getAvailableFulfilmentFloat, canReserveFloat } from '../src/lib/fulfilment-float';
import { getPilotAudit } from '../src/lib/pilot-audit';

async function main() {
  console.log('Running money smoke tests...');

  // Test 1: basket pricing adds 20% markup
  const items: BasketItem[] = [
    { productId: 'milk-1l-semi', quantity: 2 },
    { productId: 'bread-white-800g', quantity: 1 },
  ];
  const totals = calculateBasketTotals(items, { postcode: 'TN1 1AA' });
  assert.ok(totals.goodsSubtotalRrpPence > 0, 'goodsSubtotalRrpPence calculated');
  assert.equal(totals.goodsMarkupPence, Math.round(totals.goodsSubtotalRrpPence * 0.2));
  assert.equal(totals.customerTotalPence, totals.goodsSubtotalRrpPence + totals.goodsMarkupPence + totals.deliveryFeePence + totals.idCheckFeePence);
  assert.equal(totals.shopFloatRequiredPence, totals.goodsSubtotalRrpPence);
  assert.ok(totals.warnings.length >= 0); // may have estimate warnings

  // Test 2: restricted item adds ID fee
  const restrictedItems: BasketItem[] = [{ productId: 'paracetamol-16pk', quantity: 1 }];
  const restrictedTotals = calculateBasketTotals(restrictedItems, { postcode: 'TN1 1AA' });
  assert.ok(restrictedTotals.idCheckFeePence === 200, 'ID check fee applied');
  assert.ok(restrictedTotals.hasRestrictedItems);

  // Test 3: float gate (local)
  const floatAvailable = await getAvailableFulfilmentFloat();
  assert.ok(floatAvailable >= 5000, 'local default float £50 available');
  const canReserve = await canReserveFloat(2000);
  assert.ok(canReserve, 'can reserve small basket');

  // Test 4: pilot audit has money fields
  const audit = await getPilotAudit();
  assert.ok('canTakeGoodsPayment' in audit, 'audit has canTakeGoodsPayment');
  assert.ok('firstRevenueBlockers' in audit, 'audit has firstRevenueBlockers');
  assert.ok('availableFulfilmentFloatPence' in audit, 'audit has float');
  assert.ok(typeof audit.canTakeLivePayment === 'boolean');

  // Test 5: no mock wording check (already in pilot smoke)
  console.log('Money smoke tests passed. Example basket:', {
    goodsRrp: totals.goodsSubtotalRrpPence,
    markup: totals.goodsMarkupPence,
    delivery: totals.deliveryFeePence,
    customerTotal: totals.customerTotalPence,
    floatRequired: totals.shopFloatRequiredPence,
    profit: totals.estimatedGrossProfitPence,
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
