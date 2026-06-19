# Doorin5 — Tunbridge Wells paid local pilot

Doorin5 is a Next.js App Router application for a controlled local shop-and-deliver service in Tunbridge Wells. It supports a no-secrets local fallback walkthrough and a persistent Supabase + Stripe test/live path.

The paid journey is:

1. James creates a tokenised customer link.
2. The customer chooses catalogue goods or requests a custom item.
3. Doorin5 shows goods at RRP, the default 20% goods markup, delivery fee, any ID-check fee, and the full customer total.
4. The customer pays the full amount upfront before Doorin5 buys the goods.
5. A signed Stripe webhook marks the order paid.
6. FC assigns only paid orders to a driver.
7. The driver progresses the job and saves completion proof.

## Windows quick start (PowerShell)

Run these commands from the repository folder:

```powershell
Set-Location "C:\Users\imedt\OneDrive\Desktop\afterdarkapp\Documents\door in 5"
npm install
Copy-Item -LiteralPath .env.example -Destination .env.local
npm run smoke:pilot
npm test
npm run dev
```

Open these pages:

- `http://localhost:3000/readiness` — plain-English red/green launch blockers
- `http://localhost:3000/pilot/walkthrough` — James's exact click-by-click rehearsal
- `http://localhost:3000/order` — customer basket and payment
- `http://localhost:3000/fc` — FC control centre (`fc-local` in local fallback)
- `http://localhost:3000/driver` — driver run sheet (`driver-local` in local fallback)

Local fallback keeps state in the running Node process only. Restarting the server resets locally created orders and completion records. Never use local fallback for a real customer or real payment.

## Supabase setup

Create a Supabase project, then run these files in this order in the SQL editor:

1. `supabase/schema.sql`
2. `supabase/migrations/20240615_add_basket_economics.sql`
3. `supabase/seed-pilot.sql` (optional test data)

The schema enables RLS on every public table. The application performs server-only operations with `SUPABASE_SERVICE_ROLE_KEY`; never expose that key in a `NEXT_PUBLIC_` variable or browser code.

Copy `.env.local.example` to `.env.local` and replace every placeholder:

```powershell
Copy-Item -LiteralPath .env.local.example -Destination .env.local -Force
notepad .env.local
```

Required persistent-mode variables:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL
FC_ACCESS_CODE
DRIVER_ACCESS_CODE
```

## Stripe test checkout on Windows

Use Stripe test keys first. In `.env.local`, set:

```text
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

Install the Stripe CLI for Windows, sign in, and forward signed events:

```powershell
stripe login
stripe listen --forward-to http://localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` value printed by `stripe listen` into `.env.local`, restart `npm run dev`, then:

1. Open `/order` and choose catalogue products.
2. Submit the order and click **Pay full order upfront**.
3. Use Stripe's test card `4242 4242 4242 4242`, any future expiry, and any CVC.
4. Wait for `checkout.session.completed` in the Stripe CLI.
5. Open `/fc`; the order must appear in **Paid and ready to dispatch**.

The webhook reads the raw request body, verifies `Stripe-Signature`, checks order metadata and the paid total, and updates Supabase idempotently. `POST /api/payments/complete-test` is disabled with live Stripe keys unless `ALLOW_TEST_PAYMENT_COMPLETION=true`; leave it `false` outside an explicit test.

## Product and cash-flow model

Catalogue products live in `src/lib/product-catalog.ts`. Each product has:

- RRP in pence
- markup percentage (default 20%)
- final customer unit price
- restricted-item flag
- price-source note

The checkout total is:

```text
goods at RRP
+ goods markup (default 20%)
+ delivery fee (£5.99 core / £8.99 wider)
+ £2 ID-check fee when required
= amount charged by Stripe
```

Custom items without a known RRP cannot go straight to checkout. FC must confirm the RRP; Doorin5 calculates the 20% goods markup and sends the quote.

Important cash flow: the customer pays upfront before goods are purchased. Stripe confirmation does not mean the payout has reached the bank, so Doorin5 must keep enough fulfilment float to buy the basket. Start with a known tester and a small basket.

## Main routes and APIs

Pages:

- `/order`
- `/quote/[orderId]`
- `/track/[orderId]`
- `/fc`
- `/driver`
- `/readiness`
- `/money`
- `/pilot/walkthrough`

APIs:

- `POST /api/link` — create and, in Supabase mode, persist a tokenised customer link
- `POST /api/orders` — validate, price and create an order
- `POST /api/checkout` — create Stripe Checkout or local fallback checkout
- `POST /api/stripe/webhook` — verify Stripe and mark the order paid
- `POST /api/payments/complete-test` — local fallback / explicit Stripe test completion
- `GET /api/operations/summary` and `POST /api/dispatch`
- `GET /api/driver/jobs`, `POST /api/driver/progress`, `POST /api/driver/complete`
- `POST /api/driver/verify` — restricted-item ID-check record
- `GET /api/orders/[orderId]` — tracking summary
- `GET /api/readiness` and `GET /api/pilot/audit`

## Verification commands (PowerShell)

```powershell
npm install
npm run smoke:pilot
npm run smoke:money
npm test
npm run lint
npm run build
```

To verify the production build locally:

```powershell
$env:SMOKE_PORT = "3100"
npm run smoke
Remove-Item Env:SMOKE_PORT
```

## Live-launch rule

Open `/readiness`. Do not accept live payment until every live-launch row is green, especially Supabase persistence, signed Stripe webhook, non-default access codes, verified shop RRPs, completion persistence, and fulfilment float.
