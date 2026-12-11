import type { ElementType, ReactNode } from "react";
import { CalendarDays } from "lucide-react";

export const dashboardPanel = "min-w-0 rounded-2xl border border-brand-border bg-white shadow-card";
export const dashboardTextLink = "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary";
export const dashboardHeroLink = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-brand-primary hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

export const campusDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" });
const campusDisplayDate = new Intl.DateTimeFormat("en-IN", {
  weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata",
});

export function DashboardIntro({ title, description, actions, summary }: {
  title: string; description: string; actions: ReactNode; summary: ReactNode;
}) {
  return (
    <header className="relative isolate grid min-w-0 gap-5 overflow-hidden rounded-3xl bg-brand-primary p-5 text-white shadow-card sm:p-8 @min-[44rem]:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] @min-[44rem]:items-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#4966a3_0%,transparent_62%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-44 -z-10 size-96 rounded-full border border-white/15 ring-24 ring-white/5" />
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-xs font-semibold text-blue-100 sm:text-sm">
          <CalendarDays size={16} aria-hidden="true" />{campusDisplayDate.format(new Date())}
        </p>
        <h1 className="mt-3 break-words text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-xl break-words text-sm leading-relaxed text-blue-100 sm:text-base">{description}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">{actions}</div>
      </div>
      <div className="min-w-0 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 sm:p-5">
        {summary}
      </div>
    </header>
  );
}

export function DashboardEmpty({ icon: Icon, title, children, action }: {
  icon: ElementType; title: string; children: ReactNode; action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center bg-[radial-gradient(ellipse_at_top,#f1f4fa_0%,transparent_74%)] px-5 py-8 text-center sm:px-8 sm:py-10">
      <span className="grid size-14 place-items-center rounded-2xl border border-brand-border bg-white text-brand-primary shadow-card"><Icon size={25} aria-hidden="true" /></span>
      <h3 className="mt-4 text-lg font-bold text-brand-primary">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-text-secondary">{children}</p>
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
