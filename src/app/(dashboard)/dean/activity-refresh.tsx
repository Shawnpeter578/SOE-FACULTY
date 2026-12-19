"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

// Avoid reloading the current route (including forms and signed file URLs)
// on every tick. Only one activity check or refresh can be in flight at a time.
export default function ActivityRefresh({ version }: { version: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (pending) return;
    let timer: number;
    let checking = false;
    let lastCheck = 0;
    const controller = new AbortController();
    const schedule = () => { timer = window.setTimeout(check, 10000); };

    async function check() {
      if (controller.signal.aborted || checking || document.hidden || !navigator.onLine) return;
      window.clearTimeout(timer);
      checking = true;
      lastCheck = Date.now();
      try {
        const response = await fetch("/dean/activity", {
          cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(9000)]),
        });
        if (response.redirected || (response.ok && (await response.json()).version !== version)) {
          if (!controller.signal.aborted) startTransition(() => router.refresh());
        }
      } catch {
        // Keep the last usable dashboard during transient network failures.
      } finally {
        checking = false;
        if (!controller.signal.aborted) schedule();
      }
    }

    function resume() {
      if (!document.hidden && navigator.onLine) {
        window.clearTimeout(timer);
        if (Date.now() - lastCheck > 1500) void check();
        else if (!checking) schedule();
      }
    }

    schedule();
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [pending, router, version]);
  return null;
}
