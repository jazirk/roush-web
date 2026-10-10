import type { ReactNode } from "react";

export function PageHeader({ title, crumb, actions }: { title: string; crumb?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        {crumb && <div className="text-[13px] text-muted">{crumb}</div>}
        <h1 className="mt-1 font-display text-[30px] font-bold tracking-tight">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", aside }: { title?: string; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={`rounded-[18px] border border-line bg-white p-5 ${className}`}>
      {(title || aside) && (
        <div className="mb-3.5 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pill({ tone = "neutral", children }: { tone?: "ok" | "warn" | "bad" | "neutral" | "accent"; children: ReactNode }) {
  const bg = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", neutral: "bg-sand", accent: "bg-accent" }[tone];
  return <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold text-ink ${bg}`}>{children}</span>;
}

export const inputCls = "h-11 w-full rounded-xl border border-line-2 bg-white px-3.5 text-[15px] font-normal";
export const labelCls = "flex flex-col gap-1.5 text-[13px] font-semibold";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className={labelCls}>
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Grid({ children, min = 200 }: { children: ReactNode; min?: number }) {
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))` }}>
      {children}
    </div>
  );
}

export function Notice({ tone = "ok", children }: { tone?: "ok" | "bad"; children: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold ${tone === "ok" ? "bg-ok text-[#14532d]" : "bg-bad text-[#7c2d12]"}`}>
      {children}
    </div>
  );
}

export function LoadingPanel() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="h-9 w-56 animate-pulse rounded-lg bg-sand" />
      <div className="h-64 animate-pulse rounded-[18px] bg-white" />
    </div>
  );
}
