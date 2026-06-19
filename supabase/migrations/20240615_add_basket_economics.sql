-- Add basket economics and fulfilment float fields to Doorin5
-- Run this in Supabase SQL editor or via migration tool

-- Extend delivery_orders table
ALTER TABLE IF EXISTS delivery_orders
  ADD COLUMN IF NOT EXISTS goods_subtotal_rrp_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS goods_markup_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS goods_sell_total_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_fee_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS id_check_fee_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS customer_total_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shop_float_required_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimated_gross_profit_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS float_status text DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS payout_status text DEFAULT 'not_applicable',
  ADD COLUMN IF NOT EXISTS goods_purchase_status text DEFAULT 'not_purchased';

-- Add check constraints for enum-like fields (optional but recommended)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'delivery_orders_float_status_check'
  ) THEN
    ALTER TABLE delivery_orders
      ADD CONSTRAINT delivery_orders_float_status_check
      CHECK (float_status IN ('unknown', 'float_available', 'float_reserved', 'float_blocked', 'customer_paid', 'payout_pending', 'ready_to_shop', 'purchased'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'delivery_orders_payout_status_check'
  ) THEN
    ALTER TABLE delivery_orders
      ADD CONSTRAINT delivery_orders_payout_status_check
      CHECK (payout_status IN ('not_applicable', 'pending', 'available', 'paid_out'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'delivery_orders_goods_purchase_status_check'
  ) THEN
    ALTER TABLE delivery_orders
      ADD CONSTRAINT delivery_orders_goods_purchase_status_check
      CHECK (goods_purchase_status IN ('not_purchased', 'shopping', 'purchased', 'substituted', 'unavailable', 'refunded'));
  END IF;
END $$;

-- Extend delivery_order_items table
ALTER TABLE IF EXISTS delivery_order_items
  ADD COLUMN IF NOT EXISTS product_id text,
  ADD COLUMN IF NOT EXISTS rrp_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sell_price_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS markup_percent numeric(6,2) DEFAULT 20,
  ADD COLUMN IF NOT EXISTS line_rrp_total_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS line_sell_total_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS markup_pence integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS substitution_allowed boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS unavailable_action text DEFAULT 'contact_customer';

-- Create fulfilment_float_ledger table
CREATE TABLE IF NOT EXISTS fulfilment_float_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_type text NOT NULL CHECK (entry_type IN ('float_added', 'float_reserved', 'float_released', 'goods_purchased', 'payout_received', 'refund', 'adjustment')),
  order_id uuid REFERENCES delivery_orders(id) ON DELETE SET NULL,
  amount_pence integer NOT NULL,
  note text,
  created_at timestamptz DEFAULT now()
);

-- Index for fast float calculations
CREATE INDEX IF NOT EXISTS idx_fulfilment_float_ledger_order_id ON fulfilment_float_ledger(order_id);
CREATE INDEX IF NOT EXISTS idx_fulfilment_float_ledger_entry_type ON fulfilment_float_ledger(entry_type);
CREATE INDEX IF NOT EXISTS idx_fulfilment_float_ledger_created_at ON fulfilment_float_ledger(created_at);

ALTER TABLE fulfilment_float_ledger ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON fulfilment_float_ledger TO service_role;

-- Optional: seed some initial float for local testing (comment out for production)
-- INSERT INTO fulfilment_float_ledger (entry_type, amount_pence, note) VALUES ('float_added', 500000, 'Initial local pilot float £5000');
