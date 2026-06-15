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
