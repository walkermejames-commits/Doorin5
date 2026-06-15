import { createClient } from '@supabase/supabase-js';
import { getRuntimeConfig } from './runtime-config';

const DEFAULT_LOCAL_FULFILMENT_FLOAT_PENCE = 5000; // £50 for local testing

export interface FloatLedgerEntry {
  id?: string;
  entry_type: 'float_added' | 'float_reserved' | 'float_released' | 'goods_purchased' | 'payout_received' | 'refund' | 'adjustment';
  order_id?: string;
  amount_pence: number;
  note?: string;
  created_at?: string;
}

export async function getAvailableFulfilmentFloat(): Promise<number> {
  const config = getRuntimeConfig();
  if (!config.supabaseReady || config.localFallbackEnabled) {
    // Local fallback uses config or default
    return DEFAULT_LOCAL_FULFILMENT_FLOAT_PENCE;
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Compute available float from ledger
  const { data: entries, error } = await supabase
    .from('fulfilment_float_ledger')
    .select('entry_type, amount_pence');

  if (error || !entries) {
    console.error('Error fetching float ledger:', error);
    return 0; // safe default blocked
  }

  let available = 0;
  for (const entry of entries) {
    if (['float_added', 'payout_received', 'float_released'].includes(entry.entry_type)) {
      available += entry.amount_pence;
    } else if (['float_reserved', 'goods_purchased', 'refund'].includes(entry.entry_type)) {
      available -= entry.amount_pence;
    }
  }
  return Math.max(0, available);
}

export async function canReserveFloat(amountPence: number): Promise<boolean> {
  const available = await getAvailableFulfilmentFloat();
  return available >= amountPence;
}

export async function reserveFloatForOrder(orderId: string, amountPence: number, note = 'Reserved for order shopping'): Promise<boolean> {
  const config = getRuntimeConfig();
  if (!config.supabaseReady || config.localFallbackEnabled) {
    // In local, just check against default
    return amountPence <= DEFAULT_LOCAL_FULFILMENT_FLOAT_PENCE;
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { error } = await supabase.from('fulfilment_float_ledger').insert({
    entry_type: 'float_reserved',
    order_id: orderId,
    amount_pence: amountPence,
    note,
  });

  return !error;
}

export async function releaseFloatForOrder(orderId: string, amountPence: number, note = 'Released - order cancelled or adjusted'): Promise<void> {
  const config = getRuntimeConfig();
  if (config.localFallbackEnabled) return;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  await supabase.from('fulfilment_float_ledger').insert({
    entry_type: 'float_released',
    order_id: orderId,
    amount_pence: amountPence,
    note,
  });
}

export async function recordGoodsPurchased(orderId: string, amountPence: number, note = 'Goods purchased by FC'): Promise<void> {
  const config = getRuntimeConfig();
  if (config.localFallbackEnabled) return;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  await supabase.from('fulfilment_float_ledger').insert({
    entry_type: 'goods_purchased',
    order_id: orderId,
    amount_pence: amountPence,
    note,
  });
}

export async function recordPayoutReceived(orderId: string | null, amountPence: number, note = 'Stripe payout received'): Promise<void> {
  const config = getRuntimeConfig();
  if (config.localFallbackEnabled) return;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  await supabase.from('fulfilment_float_ledger').insert({
    entry_type: 'payout_received',
    order_id: orderId,
    amount_pence: amountPence,
    note,
  });
}

export async function getFloatStatusForOrder(orderId: string): Promise<string> {
  // This would query orders table in real impl, simplified here
  return 'unknown';
}
