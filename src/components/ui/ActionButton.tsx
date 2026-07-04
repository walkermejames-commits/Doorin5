import Link from "next/link";
import type { ReactNode } from "react";

type ActionButtonProps = {
  children: ReactNode;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  tone?: "primary" | "secondary" | "dark" | "ghost";
  className?: string;
};

const tones = {
  primary: "border border-[var(--duck-bronze)] bg-[var(--duck-velvet)] text-[var(--duck-cream)] hover:bg-[var(--duck-velvet-dark)]",
  secondary: "border border-[var(--duck-gold)] bg-[var(--duck-gold)] text-[#080606] hover:bg-[#d7b98a]",
  dark: "border border-[var(--duck-bronze)] bg-[var(--duck-background-panel)] text-[var(--duck-cream)] hover:bg-[var(--duck-background-panel-soft)]",
  ghost: "border border-[var(--duck-bronze)] bg-white/10 text-[var(--duck-cream)] hover:border-[var(--duck-gold)]",
};

export function ActionButton({ children, href, type = "button", onClick, disabled, tone = "primary", className = "" }: ActionButtonProps) {
  const classes = `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {children}
    </button>
  );
}
