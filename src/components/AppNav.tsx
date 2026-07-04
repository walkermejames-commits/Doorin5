'use client';

import { Bike, ClipboardList, Home, MapPinned, PackageCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PilotModePill } from './PilotModePill';

const links = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/order', label: 'Order', icon: ClipboardList },
  { href: '/fc', label: 'FC', icon: PackageCheck },
  { href: '/driver', label: 'Driver', icon: Bike },
  { href: '/quote/demo-1001', label: 'Quote', icon: Sparkles },
  { href: '/track/demo-1002', label: 'Track', icon: MapPinned },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--duck-bronze)] bg-[rgba(8,6,6,0.9)] backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="duck-mark" aria-hidden="true">
              D5
            </span>
            <span className="leading-tight">
              <span className="block text-[0.66rem] font-black uppercase tracking-[0.18em] text-[var(--duck-gold)]">James Ventures</span>
              <span className="block text-lg font-black tracking-tight text-[var(--duck-cream)]">Doorin5</span>
              <span className="block text-xs font-bold uppercase tracking-wide text-[var(--duck-text-muted)]">Local errands, properly handled</span>
            </span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2 pb-1 lg:justify-center lg:pb-0">
          {links.map((link) => {
            const active = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href.split('/demo')[0]));
            const Icon = link.icon;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition ${
                  active ? 'bg-[rgba(201,164,93,0.14)] text-[var(--duck-gold)]' : 'text-[var(--duck-text-muted)] hover:bg-white/10 hover:text-[var(--duck-cream)]'
                }`}
              >
                <Icon size={16} />
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden lg:block">
          <PilotModePill label="Local fallback" />
        </div>
      </nav>
    </header>
  );
}
