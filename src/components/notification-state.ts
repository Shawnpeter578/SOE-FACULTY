"use client";

import { useSyncExternalStore } from "react";

type Entry = { id: string; at: string };
const activityKey = (item: Entry) => `${item.id}:${item.at}`;
type ReadState = { through: number; keys: string[] };
const changed = "dayzmark:activity-read";
const memory = new Map<string, string>();

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changed, callback);
  };
}

function read(key: string) {
  try {
    return memory.get(key) ?? localStorage.getItem(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}

function parse(raw: string | null): ReadState {
  if (raw) {
    try {
      const state = JSON.parse(raw);
      if (Number.isFinite(state?.through) && Array.isArray(state.keys)) return state;
    } catch {
      // Older faculty clients stored an ISO read-through date.
      const through = Date.parse(raw);
      if (Number.isFinite(through)) return { through, keys: [] };
    }
  }
  return { through: 0, keys: [] };
}

export function useReadActivity(userId: string, workspace: "dean" | "faculty" | "co-faculty" = "dean") {
  const key = workspace === "faculty" ? `eventdesk:notifications-read-through:${userId}` : `dayzmark:${workspace}-activity:${userId}`;
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const state = parse(raw);
  const seen = new Set(state.keys);
  function isUnread(item: Entry) {
    return raw !== null && Date.parse(item.at) > state.through && !seen.has(activityKey(item));
  }
  function markRead(items: Entry[], all = false) {
    if (!items.length) return;
    const latest = parse(read(key));
    const value = JSON.stringify(all
      ? { through: Math.max(latest.through, ...items.map((item) => Date.parse(item.at))), keys: [] }
      : { through: latest.through, keys: [...new Set([...latest.keys, ...items.map(activityKey)])].slice(-1000) });
    try {
      localStorage.setItem(key, value);
      memory.delete(key);
    } catch {
      memory.set(key, value);
    }
    window.dispatchEvent(new Event(changed));
  }
  return { isUnread, markRead };
}
