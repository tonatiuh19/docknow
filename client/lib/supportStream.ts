import type { SupportStreamEvent } from "@shared/api";

/**
 * Incremental Server-Sent Events parser for the support assistant stream.
 * Feed it decoded text chunks; it returns every complete event and keeps the remainder.
 */
export function createSseParser() {
  let buffer = "";
  return (chunk: string): SupportStreamEvent[] => {
    buffer += chunk.replace(/\r\n/g, "\n");
    const events: SupportStreamEvent[] = [];
    let sep = buffer.indexOf("\n\n");
    while (sep !== -1) {
      const frame = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      sep = buffer.indexOf("\n\n");
      let event = "";
      const data: string[] = [];
      for (const line of frame.split("\n")) {
        if (!line || line.startsWith(":")) continue;
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
      if (!event) continue;
      try {
        events.push({ event, data: data.length ? JSON.parse(data.join("\n")) : {} } as SupportStreamEvent);
      } catch {
        // Ignore a malformed frame; the stream keeps going.
      }
    }
    return events;
  };
}

const VISITOR_KEY = "docknow_support_visitor";

/** Anonymous, random visitor key so signed-out people can keep their chat (claimed on sign-in). */
export function supportVisitorKey(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY);
    if (existing && /^[A-Za-z0-9_-]{24,128}$/.test(existing)) return existing;
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    const key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(VISITOR_KEY, key);
    return key;
  } catch {
    return "";
  }
}

export type SupportAudience = "guest" | "host";

const ACTIVE_KEY = (audience: SupportAudience) => `docknow_support_chat_${audience}`;

export function readActiveSupportChat(audience: SupportAudience): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(ACTIVE_KEY(audience));
  } catch {
    return null;
  }
}

export function writeActiveSupportChat(audience: SupportAudience, chatId: string | null) {
  try {
    if (typeof window === "undefined") return;
    if (chatId) window.localStorage.setItem(ACTIVE_KEY(audience), chatId);
    else window.localStorage.removeItem(ACTIVE_KEY(audience));
  } catch {
    // storage unavailable (private mode) — the chat still works for this tab
  }
}

/** Page context sent with every message so the assistant knows where the person is. */
export function supportContextFromPath(pathname: string) {
  const marina = pathname.match(/^\/discover\/([^/?#]+)/);
  const booking = pathname.match(/^\/reservations\/(\d+)/);
  return {
    path: pathname.slice(0, 200),
    marina_slug: marina ? decodeURIComponent(marina[1]) : null,
    booking_id: booking ? Number(booking[1]) : null,
  };
}
