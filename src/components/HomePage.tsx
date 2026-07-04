import { ArrowRight, BadgeCheck, Bike, ClipboardList, MapPin, PackageCheck, Route, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { serviceAreas } from "../lib/local-delivery";
import { ActionButton } from "./ui/ActionButton";
import { SectionCard } from "./ui/SectionCard";

const flow = [
  { title: "Tell us what you need", copy: "Shop, items, notes, urgency and dropoff details.", icon: ClipboardList },
  { title: "FC prices it", copy: "A human checks distance, stock risk, service fee and item cost.", icon: PackageCheck },
  { title: "You approve", copy: "No payment is taken until you accept the quote.", icon: Sparkles },
  { title: "Driver handles it", copy: "Paid jobs move to dispatch, driver progress and tracking.", icon: Bike },
];

export default function HomePage() {
  return (
    <main className="min-h-screen text-[var(--duck-cream)]">
      <section className="relative isolate overflow-hidden">
        <Image src="/pantiles-hero.jpg" alt="The Pantiles in Royal Tunbridge Wells" fill priority sizes="100vw" className="absolute inset-0 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[rgba(8,6,6,0.94)] via-[rgba(91,17,23,0.76)] to-[rgba(27,7,9,0.34)]" />

        <div className="relative mx-auto flex min-h-[74vh] max-w-7xl flex-col justify-end px-4 pb-10 pt-14 sm:px-6 lg:px-8">
          <div className="max-w-3xl pb-5">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[rgba(201,164,93,0.14)] px-4 py-2 text-sm font-black uppercase text-[var(--duck-gold)] ring-1 ring-[rgba(201,164,93,0.28)]">
              <MapPin size={16} />
              Tunbridge Wells concierge delivery
            </p>
            <h1 className="text-5xl font-black leading-tight text-[var(--duck-cream)] sm:text-6xl lg:text-7xl">Doorin5</h1>
            <p className="mt-4 text-2xl font-black text-[var(--duck-gold)]">Local errands, properly handled.</p>
            <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--duck-text-muted)] sm:text-xl sm:leading-8">
              Tell us what you need. FC prices it. You approve before paying.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ActionButton href="/order" tone="secondary">
                Start a request <ArrowRight size={18} />
              </ActionButton>
              <ActionButton href="/quote/demo-1001" tone="ghost" className="border-white/30 bg-white/10 text-[var(--duck-cream)] hover:bg-white/20">
                View sample quote <Sparkles size={18} />
              </ActionButton>
              <ActionButton href="/readiness" tone="ghost" className="border-white/30 bg-white/10 text-[var(--duck-cream)] hover:bg-white/20">
                Pilot readiness <BadgeCheck size={18} />
              </ActionButton>
            </div>
          </div>

          <div className="grid max-w-5xl gap-3 sm:grid-cols-3">
            {["No instant surprise charges", "FC-led quote approval", "Paid jobs only reach drivers"].map((signal) => (
              <div key={signal} className="rounded-lg border border-[rgba(109,87,54,0.55)] bg-[rgba(21,17,16,0.7)] p-4 font-black text-[var(--duck-cream)] backdrop-blur">
                {signal}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-4">
          {flow.map((item) => (
            <SectionCard key={item.title}>
              <item.icon className="text-[var(--duck-gold)]" size={24} />
              <h2 className="mt-4 text-xl font-black">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--duck-text-muted)]">{item.copy}</p>
            </SectionCard>
          ))}
        </div>
      </section>

      <section className="border-y border-[var(--duck-bronze)] bg-[var(--duck-background-panel)] text-[var(--duck-cream)]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          <div>
            <p className="text-sm font-black uppercase tracking-wide text-[var(--duck-gold)]">Local coverage</p>
            <h2 className="mt-2 text-3xl font-black">Serving Tunbridge Wells, Southborough, Rusthall, Pembury and nearby.</h2>
            <p className="mt-4 leading-7 text-[var(--duck-text-muted)]">
              The app is built around careful FC judgement: realistic item costs, clear delivery fees, age checks and friendly quote notes.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {serviceAreas.map((area) => (
              <div key={area} className="flex items-center gap-3 rounded-lg border border-[rgba(109,87,54,0.55)] bg-[rgba(201,164,93,0.08)] p-4">
                <BadgeCheck className="text-[var(--duck-gold)]" size={20} />
                <span className="font-bold">{area}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
        <SectionCard title="Show the FC workflow" intro="Perfect for demoing the control centre and quote builder.">
          <ActionButton href="/fc" tone="dark">
            Open FC board <PackageCheck size={18} />
          </ActionButton>
        </SectionCard>
        <SectionCard title="Show live customer tracking" intro="A paid assigned sample job is ready for the walkthrough.">
          <ActionButton href="/track/demo-1002" tone="primary">
            Track sample order <Route size={18} />
          </ActionButton>
        </SectionCard>
      </section>
    </main>
  );
}
