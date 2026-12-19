"use client";

import { AfterFive } from "@/components/after-five";
import type { ReactNode } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { FileText, LayoutDashboard, UserRound, UsersRound } from "lucide-react";
import { ProfileAvatar } from "@/components/profile-avatar";
import ReportProblem from "@/components/report-problem";
import WorkspaceTopBar, { workspaceInitials } from "@/components/workspace-top-bar";
import DeanNotifications from "./notifications";
import ActivityRefresh from "./activity-refresh";
import { activityVersion, type DeanActivity } from "./activity-key";

const sidebarLinks = [
  { label: "Dashboard", href: "/dean/dashboard", icon: LayoutDashboard },
  { label: "Requests", href: "/dean/proposals", icon: FileText },
  { label: "Reports", href: "/dean/reports", icon: UsersRound },
];

function sidebarClass(active: boolean) {
  return `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-brand-primary transition-colors hover:bg-brand-border ${active ? "bg-brand-selected font-semibold" : "font-medium"}`;
}

function NavigationProgress() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="ml-auto size-4 rounded-full border-2 border-brand-primary/25 border-t-brand-primary motion-safe:animate-spin"><span className="sr-only">Loading…</span></span> : null;
}

export default function DeanWorkspace({ deanId, name, activity, children }: { deanId: string; name: string; activity: DeanActivity[]; children: ReactNode }) {
  const pathname = usePathname();
  const onRequests = pathname.startsWith("/dean/proposals");
  const onReports = pathname.startsWith("/dean/reports");
  const onProfile = pathname === "/dean/profile";
  const onDashboard = pathname === "/dean/dashboard";
  const initials = workspaceInitials(name, "D");

  return (
    <div data-dean-workspace className="min-h-screen bg-brand-canvas text-text-primary lg:grid lg:grid-cols-[16.25rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen min-w-0 flex-col overflow-y-auto border-r border-brand-border bg-brand-surface lg:flex">
        <Link href="/dean/dashboard" className="flex h-16 shrink-0 items-center gap-2 border-b border-brand-border px-6 text-xl font-bold text-brand-primary hover:bg-brand-border">
          <AfterFive />
        </Link>
        <nav aria-label="Dean navigation" className="space-y-1 px-3 pt-4">
          {sidebarLinks.map(({ label, href, icon: Icon }) => {
            const active = href === "/dean/reports" ? onReports
              : href === "/dean/proposals" ? onRequests
                : onDashboard;
            return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={sidebarClass(active)}><Icon size={19} aria-hidden="true" />{label}<NavigationProgress /></Link>;
          })}
        </nav>
        <div className="mt-auto space-y-2 p-3">
          <ReportProblem className="w-full rounded-xl border border-brand-border bg-brand-canvas p-4 text-left text-sm font-semibold text-brand-primary hover:bg-brand-selected">
            Report a problem
            <span className="mt-1 block text-xs font-normal text-text-secondary">Send an issue or complaint to After Five.</span>
          </ReportProblem>
          <Link href="/dean/profile" aria-current={onProfile ? "page" : undefined} className={sidebarClass(onProfile)}><UserRound size={19} aria-hidden="true" />Profile<NavigationProgress /></Link>
          <Link href="/dean/profile" className="flex items-center gap-3 rounded-xl border-t border-brand-border p-3 hover:bg-brand-border">
            <ProfileAvatar initials={initials} className="size-9 rounded-full bg-brand-selected text-sm font-bold text-brand-primary" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-brand-primary">{name}</span>
              <span className="block text-xs text-text-secondary">Dean</span>
            </span>
          </Link>
        </div>
      </aside>
      <div className="flex min-h-screen min-w-0 flex-col">
        <ActivityRefresh version={activityVersion(activity)} />
        <WorkspaceTopBar
          role="Dean"
          name={name}
          initials={initials}
          searchPath="/dean/proposals"
          searchLabel="Search requests by title, venue or faculty member"
          notifications={<DeanNotifications key={pathname} deanId={deanId} activity={activity} />}
        />
        <main className="min-w-0 flex-1 px-4 pb-8 sm:px-6 lg:px-8">{children}</main>
        <nav aria-label="Mobile dean navigation" className="sticky bottom-0 z-20 grid grid-cols-4 border-t border-brand-border bg-brand-surface px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden">
          {[
            { href: "/dean/dashboard", label: "Dashboard", active: onDashboard, icon: LayoutDashboard },
            { href: "/dean/proposals", label: "Requests", active: onRequests, icon: FileText },
            { href: "/dean/reports", label: "Reports", active: onReports, icon: UsersRound },
            { href: "/dean/profile", label: "Profile", active: onProfile, icon: UserRound },
          ].map(({ href, label, active, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg text-xs font-semibold text-brand-primary hover:bg-brand-border ${active ? "bg-brand-selected" : ""}`}>
              <Icon size={20} aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
