import i18n from "@/i18n";
import { localizeApiError } from "@/lib/translateApiError";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Smoothly bring a focus target into view (wizard steps, errors, CTAs). */
export function scrollElementIntoView(
  el: Element | null | undefined,
  options?: ScrollIntoViewOptions,
) {
  if (!el || typeof (el as HTMLElement).scrollIntoView !== "function") return;
  requestAnimationFrame(() => {
    (el as HTMLElement).scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest",
      ...options,
    });
  });
}

export function scrollToSelector(
  selector: string,
  root: ParentNode = document,
) {
  scrollElementIntoView(root.querySelector(selector));
}

/** Local calendar day as YYYY-MM-DD (never UTC via toISOString). */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** YYYY-MM-DD prefix from a date or ISO string. */
export function toDateKey(value: string | null | undefined): string {
  if (value == null || value === "") return "";
  const text = String(value).trim();
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? text : toLocalDateString(parsed);
}

/** Parse YYYY-MM-DD (or an ISO datetime) as a local calendar Date. */
export function parseLocalDate(value: string | null | undefined): Date {
  if (value == null || value === "") return new Date(NaN);
  const text = String(value).trim();
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date(text);
}

/**
 * Normalize API/axios failures to a string safe to render in React, localized to the site language
 * (API `code` → errors.codes.*, known messages → errors.*, otherwise generic + original detail).
 */
export function toApiErrorMessage(error: unknown, fallback: string): string {
  const data =
    error && typeof error === "object" && "response" in error
      ? (error as { response?: { data?: unknown } }).response?.data
      : null;
  const code =
    data && typeof data === "object" && typeof (data as Record<string, unknown>).code === "string"
      ? String((data as Record<string, unknown>).code)
      : null;
  return localizeApiError(rawApiErrorMessage(error, fallback), code);
}

function rawApiErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "string" && error.trim()) return error.trim();

  const data =
    error && typeof error === "object" && "response" in error
      ? (error as { response?: { data?: unknown } }).response?.data
      : error;

  if (typeof data === "string" && data.trim()) return data.trim();

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    const nested = record.error ?? record.message;
    if (typeof nested === "string" && nested.trim()) return nested.trim();
    if (nested && typeof nested === "object") {
      const nestedRecord = nested as Record<string, unknown>;
      if (typeof nestedRecord.message === "string" && nestedRecord.message.trim()) {
        return nestedRecord.message.trim();
      }
      if (typeof nestedRecord.error === "string" && nestedRecord.error.trim()) {
        return nestedRecord.error.trim();
      }
    }
  }

  if (error instanceof Error && error.message.trim()) return error.message.trim();
  return fallback;
}

/** Normalize select/radio options from JSON columns or stringified arrays. */
export function parseSelectOptions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === "string" && item.trim() !== "",
    );
  }
  if (typeof value === "string" && value.trim()) {
    try {
      return parseSelectOptions(JSON.parse(value));
    } catch {
      return [];
    }
  }
  return [];
}

export function formatLocalDate(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
): string {
  if (!value) return "—";
  const date = parseLocalDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(currentUiLocale(), options);
}

/** BCP-47 tag of the current site language (falls back to en-US outside the browser/i18n). */
function currentUiLocale(): string {
  try {
    const lng = String(i18n.language || "en");
    return lng.startsWith("es") ? "es-MX" : "en-US";
  } catch {
    return "en-US";
  }
}
