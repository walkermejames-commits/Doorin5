"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, CreditCard, Loader2, Plus, Route, Sparkles, Trash2 } from "lucide-react";
import { DeliveryOrder, formatMoney, isLikelyServiceArea } from "../../lib/local-delivery";
import { ActionButton } from "../../components/ui/ActionButton";
import { PageShell } from "../../components/ui/PageShell";
import { SectionCard } from "../../components/ui/SectionCard";
import { StatusPill } from "../../components/ui/StatusPill";

type ItemRow = {
  name: string;
  quantity: number;
  notes: string;
  ageRestricted: boolean;
};

const blankItem: ItemRow = { name: "", quantity: 1, notes: "", ageRestricted: false };
const urgencyOptions = ["ASAP", "Within 60 minutes", "Tonight", "Schedule with FC"];

type CheckoutSession = {
  provider: "stripe" | "local_fallback";
  sessionId?: string;
  id?: string;
  checkoutUrl?: string | null;
  amountTotalPence: number;
  status: string;
};

export default function OrderPage() {
  const [pickupHint, setPickupHint] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [postcode, setPostcode] = useState("");
  const [urgency, setUrgency] = useState(urgencyOptions[0]);
  const [items, setItems] = useState<ItemRow[]>([{ ...blankItem }]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<DeliveryOrder | null>(null);
  const [checkoutSession, setCheckoutSession] = useState<CheckoutSession | null>(null);
  const [paymentComplete, setPaymentComplete] = useState(false);

  const ageCheckRequired = items.some((item) => item.ageRestricted);
  const serviceAreaOk = postcode.trim().length === 0 || isLikelyServiceArea(postcode);
  const canSubmit = useMemo(
    () =>
      customerName.trim() &&
      customerPhone.trim() &&
      (pickupHint.trim() || pickupAddress.trim()) &&
      dropoffAddress.trim() &&
      postcode.trim() &&
      serviceAreaOk &&
      items.some((item) => item.name.trim()),
    [customerName, customerPhone, dropoffAddress, items, pickupAddress, pickupHint, postcode, serviceAreaOk]
  );

  function updateItem(index: number, patch: Partial<ItemRow>) {
    setItems((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  async function submitOrder() {
    setIsSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          pickupHint,
          pickupAddress,
          dropoffAddress,
          postcode,
          urgency,
          notes: deliveryNotes,
          items: items
            .filter((item) => item.name.trim())
            .map((item) => ({
              name: item.name,
              quantity: item.quantity,
              notes: item.notes,
              ageRestricted: item.ageRestricted,
            })),
        }),
      });

      const payload = await response.json();
      const data = payload.data ?? payload;
      if (!response.ok) {
        throw new Error(payload?.details?.join(" ") || payload?.errors?.join(" ") || payload?.error || "Request could not be created.");
      }

      setCreatedOrder(data.order ?? null);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Request could not be created.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function startCheckout() {
    if (!createdOrder) return;
    setCheckoutLoading(true);
    setCheckoutError("");

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: createdOrder.id }),
      });
      const payload = await response.json();
      const data = payload.data ?? payload;
      if (!response.ok) throw new Error(payload.error ?? data.error ?? "Checkout could not be created.");

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      setCheckoutSession(data);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Checkout could not be created.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function completeDemoPayment() {
    if (!createdOrder) return;
    setPaymentLoading(true);
    setCheckoutError("");

    try {
      const response = await fetch("/api/payments/complete-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: createdOrder.id,
          providerSessionId: checkoutSession?.sessionId ?? checkoutSession?.id ?? `local_fallback_checkout_${createdOrder.id}`,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Test payment could not be completed.");
      setPaymentComplete(true);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Test payment could not be completed.");
    } finally {
      setPaymentLoading(false);
    }
  }

  if (createdOrder) {
    return (
      <PageShell eyebrow="Pilot checkout handoff" title="Your Doorin5 request is ready for payment." intro="Stripe is used when configured. Without secrets, Doorin5 runs a local fallback test payment so the pilot flow remains safe to show.">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.44fr]">
          <SectionCard title="Payment panel" intro="Pay the delivery fee to unlock FC dispatch and driver progress in the pilot loop.">
            <div className="space-y-5">
              <div className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(201,164,93,0.12)] p-4">
                <p className="text-xs font-black uppercase text-[var(--duck-gold)]">Created order ID</p>
                <p className="mt-1 break-all text-2xl font-black text-[var(--duck-cream)]">{createdOrder.id}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <MiniMetric label="Estimated delivery fee" value={formatMoney(createdOrder.estimatedFeePence)} />
                <MiniMetric label="Payment status" value={paymentComplete ? "test paid" : createdOrder.paymentStatus ?? "unpaid"} />
                <MiniMetric label="Age check" value={createdOrder.ageCheckRequired ? "required" : "not needed"} />
              </div>

              {createdOrder.ageCheckRequired && (
                <p className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] p-4 text-sm font-black leading-6 text-[#e3bf79]">
                  This order includes a restricted item. FC will keep it visible as an exception, and the driver cannot complete handover until ID is confirmed.
                </p>
              )}

              {checkoutError && <p className="rounded-lg bg-[rgba(168,75,75,0.16)] p-4 text-sm font-bold text-[#f0b0a8]">{checkoutError}</p>}

              {!checkoutSession && !paymentComplete && (
                <ActionButton onClick={startCheckout} disabled={checkoutLoading} tone="primary" className="w-full sm:w-fit">
                  {checkoutLoading ? <Loader2 className="animate-spin" size={18} /> : <CreditCard size={18} />}
                  Pay delivery fee
                </ActionButton>
              )}

              {checkoutSession?.provider === "local_fallback" && !paymentComplete && (
                <div className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(255,255,255,0.05)] p-4">
                  <p className="text-sm font-black text-[var(--duck-cream)]">Sandbox checkout is ready.</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--duck-text-muted)]">
                    Stripe is not configured, so this local fallback uses a safe test payment step for {formatMoney(checkoutSession.amountTotalPence)}.
                  </p>
                  <ActionButton onClick={completeDemoPayment} disabled={paymentLoading} tone="dark" className="mt-4 w-full sm:w-fit">
                    {paymentLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />}
                    Complete test payment
                  </ActionButton>
                </div>
              )}

              {paymentComplete && (
                <div className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(201,164,93,0.12)] p-5">
                  <p className="flex items-center gap-2 text-lg font-black text-[var(--duck-gold)]">
                    <CheckCircle2 size={20} />
                    Test payment complete
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <ActionButton href="/fc" tone="primary">Open FC</ActionButton>
                    <ActionButton href="/driver" tone="ghost">Open driver</ActionButton>
                    <ActionButton href={`/track/${createdOrder.id}`} tone="ghost">
                      Track order <Route size={16} />
                    </ActionButton>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Still want the FC quote path?">
            <p className="text-sm leading-6 text-[var(--duck-text-muted)]">
              The quote page remains available for the FC-led flow. For a quick investor or friend walkthrough, the payment panel lets you move straight into dispatch and driver tracking.
            </p>
            <ActionButton href={`/quote/${createdOrder.id}`} tone="ghost" className="mt-4 w-full">
              Open quote page <Sparkles size={18} />
            </ActionButton>
          </SectionCard>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      eyebrow="Customer request"
      title="Tell us what you need. FC will confirm your price before you pay."
      intro="No instant checkout, no mystery totals. Share the errand details and FC will send a clear quote with item estimate, delivery fee and notes."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.38fr]">
        <SectionCard title="Delivery request" intro="Give FC enough detail to price it properly.">
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Pickup shop/place">
                <input value={pickupHint} onChange={(event) => setPickupHint(event.target.value)} className="input" placeholder="e.g. Boots, Chapel Place, closest open shop" />
              </Field>
              <Field label="Pickup address if known">
                <input value={pickupAddress} onChange={(event) => setPickupAddress(event.target.value)} className="input" placeholder="Optional" />
              </Field>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-black">Items/products wanted</h2>
                <button type="button" onClick={() => setItems((current) => [...current, { ...blankItem }])} className="inline-flex items-center gap-2 rounded-lg border border-[var(--duck-bronze)] bg-white/10 px-3 py-2 text-sm font-black text-[var(--duck-cream)]">
                  <Plus size={16} /> Add item
                </button>
              </div>
              {items.map((item, index) => (
                <div key={index} className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(255,255,255,0.05)] p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_96px_44px]">
                    <Field label={`Item ${index + 1}`}>
                      <input value={item.name} onChange={(event) => updateItem(index, { name: event.target.value })} className="input" placeholder="Milk, prescription, takeaway order" />
                    </Field>
                    <Field label="Qty">
                      <input type="number" min={1} value={item.quantity} onChange={(event) => updateItem(index, { quantity: Number(event.target.value) })} className="input" />
                    </Field>
                    <button type="button" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="mt-7 flex h-12 items-center justify-center rounded-lg border border-[var(--duck-bronze)] bg-white/10 text-[#f0b0a8]" aria-label="Remove item">
                      <Trash2 size={17} />
                    </button>
                  </div>
                  <Field label="Substitution notes">
                    <input value={item.notes} onChange={(event) => updateItem(index, { notes: event.target.value })} className="input" placeholder="Brand, size, backup choice, collection reference" />
                  </Field>
                  <label className="mt-3 flex items-center gap-3 text-sm font-bold text-[var(--duck-text-muted)]">
                    <input type="checkbox" checked={item.ageRestricted} onChange={(event) => updateItem(index, { ageRestricted: event.target.checked })} />
                    Age-restricted item
                  </label>
                </div>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Dropoff address">
                <textarea value={dropoffAddress} onChange={(event) => setDropoffAddress(event.target.value)} className="input min-h-28" placeholder="Flat, building, street and access details" />
              </Field>
              <div className="space-y-4">
                <Field label="Postcode">
                  <input value={postcode} onChange={(event) => setPostcode(event.target.value.toUpperCase())} className="input" placeholder="TN1 1AA" />
                </Field>
                <Field label="Urgency">
                  <select value={urgency} onChange={(event) => setUrgency(event.target.value)} className="input">
                    {urgencyOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
            {!serviceAreaOk && <p className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] p-4 text-sm font-bold text-[#e3bf79]">Doorin5 is currently focused on TN1, TN2, TN3, TN4, TN9 and TN10.</p>}
            {ageCheckRequired && (
              <p className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] p-4 text-sm font-black leading-6 text-[#e3bf79]">
                Restricted item selected: the FC team will treat this as an exception, add ID-check handling to the fee, and the driver must confirm valid ID before completion.
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Name">
                <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} className="input" />
              </Field>
              <Field label="Phone">
                <input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} className="input" placeholder="Mobile preferred" />
              </Field>
              <Field label="Email">
                <input value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} className="input" placeholder="For quote link" />
              </Field>
            </div>

            <Field label="Delivery notes">
              <textarea value={deliveryNotes} onChange={(event) => setDeliveryNotes(event.target.value)} className="input min-h-28" placeholder="Access code, parking, allergies, substitutions, budget ceiling, anything FC should know" />
            </Field>

            {submitError && <p className="rounded-lg bg-[rgba(168,75,75,0.16)] p-4 text-sm font-bold text-[#f0b0a8]">{submitError}</p>}
            <ActionButton onClick={submitOrder} disabled={!canSubmit || isSubmitting} tone="primary" className="w-full sm:w-fit">
              {isSubmitting ? "Sending request..." : "Send request to FC"} <ArrowRight size={18} />
            </ActionButton>
          </div>
        </SectionCard>

        <aside className="space-y-4">
          <SectionCard title="What happens next">
            <div className="space-y-3 text-sm leading-6 text-[var(--duck-text-muted)]">
              <StatusPill label="No payment yet" />
              <p>FC reviews pickup, items, urgency, distance, likely product cost and any age checks.</p>
              <p>You receive a quote showing item estimate, delivery fee, service fee, total and FC notes.</p>
              <p>Only after you accept the quote will checkout open.</p>
            </div>
          </SectionCard>
          <SectionCard title="Service feel">
            <p className="text-sm leading-6 text-[var(--duck-text-muted)]">
              Premium local errand handling for Tunbridge Wells, Southborough, Rusthall, Pembury and nearby.
            </p>
            {ageCheckRequired && <p className="mt-4 rounded-lg border border-[var(--duck-bronze)] bg-[rgba(197,139,67,0.14)] p-4 text-sm font-black text-[#e3bf79]">ID check handling adds a pilot safety fee and must be verified by the driver.</p>}
          </SectionCard>
        </aside>
      </div>
    </PageShell>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--duck-bronze)] bg-[rgba(255,255,255,0.05)] p-4">
      <p className="text-xs font-black uppercase text-[var(--duck-text-muted)]">{label}</p>
      <p className="mt-1 text-lg font-black text-[var(--duck-cream)]">{value}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-black text-[var(--duck-text-muted)]">{label}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}
