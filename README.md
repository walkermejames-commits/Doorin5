# Doorin5 - Tunbridge Wells Local Delivery MVP

Doorin5 is a focused single-driver local delivery app for Tunbridge Wells and nearby towns.

It is a small functioning pilot product:

- Secure customer delivery links
- Customer order request
- Local postcode/service-area check
- Delivery fee estimate
- Stripe Checkout when configured
- Local fallback test payment when secrets are absent
- Driver dispatch
- Driver job queue
- Driver status progression
- Completion record
- Verification flow for restricted items
- Operations summary
- Public pilot tracking summary
- Supabase schema and seed data
- Suitcase configuration endpoint
- Readiness endpoint

## Current status

The functioning pilot spine is now in place. The visible customer, FC, driver, and tracking pages are wired for a local fallback walkthrough and for persistent Supabase/Stripe operation when environment variables are configured.

The pilot-ready foundation now includes a safe runtime config checker, Stripe checkout fallback logic, Stripe webhook handling, simple pilot passcode protection, and readiness endpoints for FC/driver review.

## App Router note

The app now uses `src/app` as the only Next.js App Router root. An old top-level `app/` directory and a typo `layout.txs` file were removed because they could make local dev pick up pages without a valid root layout and show the "Missing <html> and <body> tags" overlay. If dev starts strangely, stop the server and delete `.next` before restarting.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run smoke:pilot
npm run dev
```

Open `http://localhost:3000/readiness` before a walkthrough. It shows whether the app is functioning locally, pilot ready with persistence/payments, or blocked for live launch.

## Supabase setup

Run these files in the Supabase SQL editor:

```bash
supabase/schema.sql
supabase/seed-demo.sql
```

Then fill in `.env.local` with your Supabase URL and keys.

If Supabase is not configured, Doorin5 stays runnable in local fallback mode. Local fallback is for development and walkthroughs; it does not persist new orders after a server restart and it does not represent a live paid order.

## Payment modes

Doorin5 supports two payment paths:

- **Stripe mode**: with `STRIPE_SECRET_KEY`, a publishable Stripe key, `STRIPE_WEBHOOK_SECRET`, and Supabase configured, `/api/checkout` creates a real Stripe Checkout session. The Stripe webhook is the source of truth and marks the order `paid`.
- **Local fallback mode**: without Supabase/Stripe secrets, `/api/checkout` returns a sandbox checkout result and `/api/payments/complete-test` completes a safe test payment for the local pilot flow.

The legacy `/api/complete-demo` endpoint remains temporarily for compatibility, but new customer-facing code uses `/api/payments/complete-test`.

### Testing Stripe locally

Install and sign in to the Stripe CLI, then forward checkout events to the local webhook:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` value into `.env.local` as `STRIPE_WEBHOOK_SECRET`, use Stripe test keys, restart `npm run dev`, then create an order and pay through Stripe Checkout. A successful `checkout.session.completed` event updates `delivery_orders.payment_status` to `paid`, sets `status` to `paid`, stores `stripe_session_id`, and writes status/event log rows.

## Pilot endpoints

- `GET /api/suitcase` - report deployment/config readiness
- `GET /api/readiness` - report app health, mode, warnings, and env checks
- `GET /api/pilot/audit` - machine-readable pilot readiness checklist
- `POST /api/link` - create secure customer link and share text
- `POST /api/orders` - create a local delivery order
- `POST /api/checkout` - create Stripe Checkout or a local fallback sandbox checkout
- `POST /api/payments/complete-test` - complete a local fallback or explicit Stripe test payment
- `POST /api/complete-demo` - deprecated compatibility wrapper for test payment completion
- `POST /api/dispatch` - assign a driver
- `GET /api/driver/jobs` - list local fallback or Supabase driver jobs
- `GET /api/operations/summary` - show FC-style job summary
- `POST /api/driver/progress` - move an order to the next driver status
- `POST /api/driver/complete` - save completion details
- `POST /api/driver/verify` - save verification details
- `GET /api/track-demo` - legacy public tracking summary

## Local walkthrough guide

See:

```bash
docs/DEMO_SETUP.md
```

## First pilot test script

1. Open `/readiness` and confirm the big status.
2. Open `/order`, create a customer request, and note the order ID.
3. Click **Pay delivery fee**.
4. In local fallback, complete the test payment. With Stripe configured, complete Stripe Checkout and let the webhook mark the order paid.
5. Open `/track/[orderId]` and confirm the lifecycle is visible.
6. Open `/fc`, unlock with the pilot access code, and dispatch the paid order.
7. Open `/driver`, accept the job, progress through collection and delivery, then save proof.
8. For restricted items, complete the ID check before proof of delivery.
9. Re-open tracking and confirm the order reaches completed.

## Live paid launch blockers

Before taking live orders, the app still needs:

- Authentication
- Driver account controls
- Live location
- Error monitoring
- Basic admin controls
- Production Supabase project with service-role env vars configured
- Stripe webhook deployed and tested outside local fallback mode

## First commercial goal

Use the pilot walkthrough to pitch one local takeaway, shop, or independent driver workflow. The first milestone is not national scale. The first milestone is one real local business saying yes.

## First paid pilot (NEW - basket + float model)

Doorin5 now charges the **full basket**:

1. Shop goods at RRP
2. 20% markup on goods (Doorin5 service fee)
3. Delivery fee (£5.99 core / £8.99 wider)
4. +£2 ID-check fee for restricted items

**Core formula**:
- goodsSubtotalRrpPence = sum(item.rrpPence × qty)
- goodsMarkupPence = round(goodsSubtotalRrpPence × 0.20)
- customerTotalPence = goodsSubtotalRrpPence + goodsMarkupPence + deliveryFeePence + idCheckFeePence
- shopFloatRequiredPence = goodsSubtotalRrpPence (cash needed to buy goods)
- estimatedGrossProfitPence = goodsMarkupPence + deliveryFeePence + idCheckFeePence

**Critical cash-flow rule**: Stripe confirmation ≠ immediate cash in bank. Payouts can take days. Doorin5 **must** have enough fulfilment float in the ledger **before** shopping or dispatching.

### Fulfilment float
- Local default: £50 (configurable via DEFAULT_LOCAL_FULFILMENT_FLOAT_PENCE)
- Supabase mode: sum(added + released + payouts) − sum(reserved + purchased + refunds)
- Orders with shopFloatRequiredPence > availableFloat are blocked (float_status = 'float_blocked')
- FC must mark goods purchased → records goods_purchased entry → releases float pressure

### First paid pilot checklist
1. Supabase connected (or local fallback for test)
2. Stripe test checkout works (or local test payment)
3. Webhook marks order paid + payout_status=pending
4. Customer sees goods RRP + 20% markup + delivery + ID fee on /order and /checkout
5. FC dashboard shows goods cost, markup, profit, float required, payout pending
6. FC confirms enough float → marks goods purchased
7. Dispatch only when paid + purchased + float safe
8. Driver completes
9. Switch to live Stripe keys ONLY after controlled test with known customer
10. First real order from known local tester/shop

### Recommended first float
Start with £50–£100 float. Cap first baskets to £25 RRP max until payout history builds.

## Basket and cash-flow model

Customer pays upfront for goods + markup + delivery.
Doorin5 buys goods from shop using float.
Stripe payout later reimburses + profit.
Never shop an order without confirmed float reservation.

## Product markup model

All catalogue items use conservative starter RRPs marked "starter estimate - verify before live use".
20% markup is hard-coded in basket-pricing.ts.
Custom items without RRP require FC price confirmation before checkout to avoid undercharging.

## How to test local fallback (with goods basket)

1. No secrets in .env.local
2. npm run dev
3. /order → add items from catalogue or custom
4. See customerTotalPence includes goods + 20%
5. Checkout uses local_fallback, shows full amount
6. Complete test payment
7. /fc sees float status, can "Mark goods purchased"
8. Dispatch works

## How to test Stripe test mode

1. Add test keys + webhook secret
2. Forward webhook with Stripe CLI
3. Place order with goods
4. Pay via Stripe Checkout (full customerTotalPence)
5. Webhook fires → order paid, payout pending, ready_to_shop if float ok

## How to know it is ready for live money

Open /money or GET /api/pilot/audit
Look for:
- canTakeLivePayment: true
- liveLaunchRiskLevel: "low"
- firstRevenueBlockers: []
- availableFulfilmentFloatPence >= basket RRP

## First real order checklist
1. Open /money — confirm status
2. Confirm float available
3. Place small controlled order (£10-15 basket)
4. Customer pays full amount
5. FC marks goods purchased
6. Dispatch to test driver
7. Complete delivery
8. Log payout when arrives
9. Celebrate first £ revenue

## Smoke tests

```bash
npm run smoke:pilot
npm run smoke:money   # NEW
npm run lint
npm run build
```

All must pass before first paid customer.
