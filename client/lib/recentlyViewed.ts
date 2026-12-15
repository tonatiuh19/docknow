import { useEffect, useState } from "react";

/**
 * Marinas this visitor opened (per browser, newest first). A convenience only: storage can be
 * unavailable (private mode, blocked site data), so every access is guarded and failures mean "empty".
 */
export interface RecentlyViewedMarina {
  slug: string;
  name: string;
  city: string;
  region: string;
  imageUrl?: string;
}

const KEY = "docknow.recentlyViewedMarinas.v1";
const MAX = 5;
const EVENT = "docknow:recently-viewed";

export function readRecentlyViewed(): RecentlyViewedMarina[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((m): m is RecentlyViewedMarina => !!m && typeof m.slug === "string" && typeof m.name === "string").slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(marina: RecentlyViewedMarina): void {
  try {
    const next = [marina, ...readRecentlyViewed().filter((m) => m.slug !== marina.slug)].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Storage blocked or full: recently viewed is optional.
  }
}

/** Live list (updates across tabs and when another page records a visit). */
export function useRecentlyViewed(): RecentlyViewedMarina[] {
  const [items, setItems] = useState<RecentlyViewedMarina[]>(() =>
    typeof window === "undefined" ? [] : readRecentlyViewed(),
  );
  useEffect(() => {
    const refresh = () => setItems(readRecentlyViewed());
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return items;
}
