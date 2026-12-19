"use client";

import { AfterFiveMark } from "./after-five";
import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import type { ReactNode } from "react";
import LogoutButton from "./logout-button";
import { ProfileAvatar } from "./profile-avatar";

export function workspaceInitials(name: string, fallback: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || fallback;
}

type WorkspaceTopBarProps = {
  role: "Dean" | "Faculty" | "Co-Faculty";
  name: string;
  initials: string;
  searchPath: string;
  searchLabel: string;
  showSearch?: boolean;
  showOnMobile?: boolean;
  notifications: ReactNode;
  profileControl?: ReactNode;
};

export default function WorkspaceTopBar({
  role, name, initials, searchPath, searchLabel, showSearch = true, showOnMobile = true, notifications, profileControl,
}: WorkspaceTopBarProps) {
  const searchPlaceholder = role === "Dean" ? "Search requests" : role === "Co-Faculty" ? "Search assignments" : "Search events";
  const pathname = usePathname();
  const params = useSearchParams();
  const localSearch = pathname === searchPath;
  const query = localSearch ? params.get("q") ?? "" : "";
  return (
    <header className={`${showOnMobile ? 'flex' : 'hidden lg:flex'} relative z-10 mx-3 mt-3 min-h-16 shrink-0 items-center gap-2 rounded-2xl border border-brand-border bg-brand-surface/90 px-2.5 shadow-sm sm:mx-5 sm:gap-4 sm:rounded-3xl sm:px-5 lg:mx-8 lg:mt-5 lg:min-h-[4.5rem] lg:gap-5 lg:px-6 xl:px-8`}>
      <div className={`${showSearch ? "hidden lg:flex" : "flex min-w-0"} shrink-0 items-center gap-2.5`}>
        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-selected text-brand-primary">
          <AfterFiveMark className="w-5 text-[#153055]" />
        </span>
        <p className="text-sm font-bold text-brand-primary">{role}<span className="hidden sm:inline"> workspace</span></p>
      </div>
      {showSearch && (
        <Form
          action={searchPath}
          onSubmit={localSearch ? (event) => {
            event.preventDefault();
            const next = new URLSearchParams(params);
            const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
            if (value) next.set("q", value);
            else next.delete("q");
            next.delete("page");
            const url = next.size ? `${searchPath}?${next}` : searchPath;
            if (url !== location.pathname + location.search) window.history.pushState(null, "", url);
          } : undefined}
          role="search"
          aria-label={searchLabel}
          className="flex min-h-12 min-w-0 max-w-xl flex-1 items-center gap-2 rounded-full border border-brand-border bg-brand-canvas py-0.5 pl-3 pr-1.5 transition-colors focus-within:border-brand-primary focus-within:bg-brand-surface focus-within:ring-2 focus-within:ring-brand-primary/15 sm:gap-3 sm:pl-4"
        >
          <Search className="size-4 shrink-0 text-brand-primary sm:size-5" aria-hidden="true" />
          <input
            key={pathname + query}
            defaultValue={query}
            type="search"
            name="q"
            maxLength={120}
            aria-label={searchLabel}
            placeholder="Search"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text-primary outline-none placeholder:text-text-secondary sm:text-sm"
          />
          <button type="submit" aria-label={searchPlaceholder} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto sm:px-4 sm:text-sm sm:font-semibold">
            <span className="hidden sm:inline">Search</span>
            <ArrowRight className="size-4 sm:hidden" aria-hidden="true" />
          </button>
        </Form>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
        {notifications}
        <span className="hidden h-7 w-px bg-brand-border xl:block" aria-hidden="true" />
        {profileControl ?? <Link href={role === "Dean" ? "/dean/profile" : "/faculty/profile"} aria-label="Your profile" className="flex min-h-11 items-center gap-2.5 rounded-full p-1 text-brand-primary transition-colors hover:bg-brand-selected focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary xl:pr-3">
          <ProfileAvatar initials={initials} className="size-9 rounded-full bg-brand-selected text-sm font-bold" />
          <span className="hidden max-w-36 truncate text-sm font-semibold xl:block">{name}</span>
        </Link>}
        <LogoutButton />
      </div>
    </header>
  );
}
