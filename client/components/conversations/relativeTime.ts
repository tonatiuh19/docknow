/** Compact inbox timestamp: now · 5m · 14:05 · Tue · Mar 4 */
export function relativeTime(iso: string | null, locale: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return locale.startsWith("es") ? "ahora" : "now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(d);
  if (diff < 7 * 86_400_000) return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(d);
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(d);
}
