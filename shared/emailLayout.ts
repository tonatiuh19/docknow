/**
 * DockNow email layout — faithful copy of the "EMAIL DESIGN SYSTEM" section in api/index.ts
 * (dnEmail / dnEmailText). The API cannot import from shared/ (Vercel serverless), so keep the
 * two in sync. Used by shared/*Email.ts (scripts + tests).
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type DnEmailLocale = "en" | "es";
export type DnEmailTone = "info" | "success" | "warning" | "danger";

export type DnEmailBlock =
  /** Paragraph. `html` is trusted markup: escape user values with escapeHtml() first. */
  | { type: "p"; html: string; muted?: boolean; small?: boolean }
  /** One-time code, shown large and spaced. */
  | { type: "code"; code: string; label?: string; hint?: string }
  /** Label → value summary box. Values are plain text (escaped here) unless `htmlValues`. */
  | { type: "details"; title?: string; rows: Array<[string, string | number | null | undefined]>; htmlValues?: boolean; total?: [string, string] }
  /** Primary pill button (bulletproof for Outlook). */
  | { type: "button"; label: string; href: string; secondary?: boolean }
  /** Tinted callout with an optional bold title. `html` is trusted markup. */
  | { type: "note"; tone?: DnEmailTone; title?: string; html: string }
  /** Numbered steps or bullet points. Items are trusted markup. */
  | { type: "list"; items: string[]; ordered?: boolean; title?: string }
  /** Quoted message (guest / host text). Plain text, escaped here, newlines kept. */
  | { type: "quote"; text: string; author?: string }
  | { type: "divider" }
  /** Escape hatch for tables that don't fit the blocks (invoices). Trusted markup. */
  | { type: "html"; html: string };

export type DnEmailOptions = {
  locale?: DnEmailLocale;
  /** Inbox preview line (hidden in the body). */
  preheader?: string;
  /** Small uppercase label above the title, e.g. "Host portal", "Booking #72015". */
  eyebrow?: string;
  title: string;
  /** Optional greeting line, e.g. "Hello Alex,". Plain text. */
  greeting?: string;
  blocks: DnEmailBlock[];
  /** Small line above the footer, e.g. why they got this email. Trusted markup. */
  footerNote?: string;
};

export const DN_EMAIL = {
  page: "#F2F7FB",
  card: "#FFFFFF",
  border: "#E2ECF5",
  ink: "#0C2340",
  text: "#334155",
  muted: "#64748B",
  faint: "#94A3B8",
  primary: "#0284C7",
  primaryDark: "#0369A1",
  soft: "#F6FAFD",
  headerFrom: "#E0F2FE",
  headerTo: "#E6FFFA",
  font: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  mono: "'SF Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
} as const;

const DN_EMAIL_TONES: Record<DnEmailTone, { bg: string; border: string; title: string }> = {
  info: { bg: "#F0F9FF", border: "#7DD3FC", title: "#075985" },
  success: { bg: "#F0FDF9", border: "#5EEAD4", title: "#0F766E" },
  warning: { bg: "#FFFBEB", border: "#FCD34D", title: "#92400E" },
  danger: { bg: "#FEF2F2", border: "#FCA5A5", title: "#991B1B" },
};

const DN_EMAIL_FOOTER: Record<DnEmailLocale, { tagline: string; help: string; privacy: string; terms: string; rights: string }> = {
  en: { tagline: "Book marinas, slips and moorings with confidence.", help: "Help Center", privacy: "Privacy", terms: "Terms", rights: "All rights reserved." },
  es: { tagline: "Reserva marinas, atraques y boyas con confianza.", help: "Centro de ayuda", privacy: "Privacidad", terms: "Términos", rights: "Todos los derechos reservados." },
};

let dnEmailBaseUrl = "https://docknow.com";

/** Override the public app URL used for the logo and footer links (default https://docknow.com). */
export function setDnEmailAppUrl(url: string): void {
  dnEmailBaseUrl = url.replace(/\/$/, "");
}

function dnEmailAppUrl(): string {
  return dnEmailBaseUrl;
}

function dnEmailBlock(b: DnEmailBlock): string {
  const e = DN_EMAIL;
  switch (b.type) {
    case "p":
      return `<p style="margin:0 0 16px;font-size:${b.small ? 13 : 15}px;line-height:1.65;color:${b.muted ? e.muted : e.text};">${b.html}</p>`;
    case "code":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td align="center" style="background:#F0F9FF;border:1px solid #BAE6FD;border-radius:16px;padding:22px 16px;">
        ${b.label ? `<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;font-weight:700;color:${e.primaryDark};margin-bottom:10px;">${escapeHtml(b.label)}</div>` : ""}
        <div style="font-family:${e.mono};font-size:34px;font-weight:700;letter-spacing:10px;color:${e.ink};padding-left:10px;">${escapeHtml(b.code)}</div>
        ${b.hint ? `<div style="font-size:12px;color:${e.muted};margin-top:10px;">${escapeHtml(b.hint)}</div>` : ""}
      </td></tr></table>`;
    case "details": {
      const rows = b.rows
        .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "")
        .map(
          ([k, v], i) => `<tr>
            <td style="padding:10px 0;${i ? `border-top:1px solid ${e.border};` : ""}font-size:13px;color:${e.muted};vertical-align:top;width:42%;">${escapeHtml(k)}</td>
            <td style="padding:10px 0;${i ? `border-top:1px solid ${e.border};` : ""}font-size:14px;color:${e.ink};font-weight:600;text-align:right;vertical-align:top;">${b.htmlValues ? String(v) : escapeHtml(String(v))}</td>
          </tr>`,
        )
        .join("");
      const total = b.total
        ? `<tr><td style="padding:14px 0 2px;border-top:2px solid ${e.border};font-size:14px;color:${e.ink};font-weight:700;">${escapeHtml(b.total[0])}</td>
             <td style="padding:14px 0 2px;border-top:2px solid ${e.border};font-size:18px;color:${e.ink};font-weight:800;text-align:right;">${escapeHtml(b.total[1])}</td></tr>`
        : "";
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background:${e.soft};border:1px solid ${e.border};border-radius:16px;"><tr><td style="padding:16px 20px;">
        ${b.title ? `<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700;color:${e.primaryDark};margin-bottom:4px;">${escapeHtml(b.title)}</div>` : ""}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}${total}</table>
      </td></tr></table>`;
    }
    case "button": {
      const bg = b.secondary ? "#FFFFFF" : e.primary;
      const fg = b.secondary ? e.primaryDark : "#FFFFFF";
      const border = b.secondary ? `1px solid #BAE6FD` : `1px solid ${e.primary}`;
      return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;"><tr><td align="center" bgcolor="${bg}" style="border-radius:999px;border:${border};">
        <a href="${escapeHtml(b.href)}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:${fg};text-decoration:none;border-radius:999px;">${escapeHtml(b.label)}</a>
      </td></tr></table>`;
    }
    case "note": {
      const t = DN_EMAIL_TONES[b.tone || "info"];
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr><td style="background:${t.bg};border-left:3px solid ${t.border};border-radius:12px;padding:14px 18px;">
        ${b.title ? `<div style="font-size:14px;font-weight:700;color:${t.title};margin-bottom:4px;">${escapeHtml(b.title)}</div>` : ""}
        <div style="font-size:14px;line-height:1.6;color:${e.text};">${b.html}</div>
      </td></tr></table>`;
    }
    case "list": {
      const items = b.items
        .map(
          (it, i) => `<tr><td style="vertical-align:top;padding:6px 12px 6px 0;width:26px;">
            <div style="width:24px;height:24px;line-height:24px;border-radius:999px;background:#E0F2FE;color:${e.primaryDark};font-size:12px;font-weight:700;text-align:center;">${b.ordered ? i + 1 : "&#8226;"}</div>
          </td><td style="padding:7px 0;font-size:14px;line-height:1.6;color:${e.text};">${it}</td></tr>`,
        )
        .join("");
      return `${b.title ? `<div style="font-size:14px;font-weight:700;color:${e.ink};margin:4px 0 6px;">${escapeHtml(b.title)}</div>` : ""}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">${items}</table>`;
    }
    case "quote":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr><td style="background:${e.soft};border:1px solid ${e.border};border-radius:16px;padding:16px 20px;">
        ${b.author ? `<div style="font-size:12px;font-weight:700;color:${e.primaryDark};margin-bottom:6px;">${escapeHtml(b.author)}</div>` : ""}
        <div style="font-size:15px;line-height:1.6;color:${e.ink};">${escapeHtml(b.text).replace(/\r?\n/g, "<br>")}</div>
      </td></tr></table>`;
    case "divider":
      return `<div style="height:1px;background:${e.border};margin:8px 0 22px;line-height:1px;font-size:1px;">&nbsp;</div>`;
    case "html":
      return b.html;
  }
}

/** Render a complete DockNow email (light gradient header, white card, bilingual footer). */
export function dnEmail(o: DnEmailOptions): string {
  const e = DN_EMAIL;
  const lang: DnEmailLocale = o.locale === "es" ? "es" : "en";
  const f = DN_EMAIL_FOOTER[lang];
  const app = dnEmailAppUrl();
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(o.title)}</title>
</head>
<body style="margin:0;padding:0;background:${e.page};font-family:${e.font};-webkit-font-smoothing:antialiased;">
${o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(o.preheader)}${"&#8204;&nbsp;".repeat(40)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${e.page}" style="background:${e.page};">
<tr><td align="center" style="padding:32px 14px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr><td style="background:${e.card};border:1px solid ${e.border};border-radius:22px;overflow:hidden;box-shadow:0 12px 40px rgba(12,35,64,0.06);">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td bgcolor="${e.headerFrom}" style="background:${e.headerFrom};background-image:linear-gradient(135deg,${e.headerFrom} 0%,#EAF6FF 50%,${e.headerTo} 100%);padding:30px 36px 28px;border-bottom:1px solid ${e.border};">
          <a href="${app}" target="_blank" style="text-decoration:none;"><img src="${app}/images/logo-email.png" width="96" alt="DockNow" style="display:block;width:96px;height:auto;border:0;"></a>
          ${o.eyebrow ? `<div style="display:inline-block;margin-top:22px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.75);border:1px solid #BAE6FD;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;font-weight:700;color:${e.primaryDark};">${escapeHtml(o.eyebrow)}</div>` : ""}
          <h1 style="margin:${o.eyebrow ? 12 : 22}px 0 0;font-size:26px;line-height:1.25;font-weight:800;color:${e.ink};letter-spacing:-0.3px;">${escapeHtml(o.title)}</h1>
        </td></tr>
        <tr><td style="padding:30px 36px 14px;">
          ${o.greeting ? `<p style="margin:0 0 14px;font-size:16px;font-weight:600;color:${e.ink};">${escapeHtml(o.greeting)}</p>` : ""}
          ${o.blocks.map(dnEmailBlock).join("\n")}
        </td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:22px 20px 8px;font-size:12px;line-height:1.7;color:${e.faint};">
      ${o.footerNote ? `<div style="margin-bottom:10px;color:${e.muted};">${o.footerNote}</div>` : ""}
      <div style="color:${e.muted};">${escapeHtml(f.tagline)}</div>
      <div style="margin:6px 0;">
        <a href="${app}/help" style="color:${e.primaryDark};text-decoration:none;">${escapeHtml(f.help)}</a>
        <span style="color:#CBD5E1;">&nbsp;&middot;&nbsp;</span>
        <a href="${app}/privacy" style="color:${e.primaryDark};text-decoration:none;">${escapeHtml(f.privacy)}</a>
        <span style="color:#CBD5E1;">&nbsp;&middot;&nbsp;</span>
        <a href="${app}/terms" style="color:${e.primaryDark};text-decoration:none;">${escapeHtml(f.terms)}</a>
      </div>
      <div>&copy; ${year} DockNow. ${escapeHtml(f.rights)}</div>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Plain-text twin of a block list (for the text/plain part). */
export function dnEmailText(o: Pick<DnEmailOptions, "title" | "greeting" | "blocks">): string {
  const strip = (h: string) => h.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const out: string[] = [o.title, ""];
  if (o.greeting) out.push(o.greeting, "");
  for (const b of o.blocks) {
    if (b.type === "p") out.push(strip(b.html), "");
    else if (b.type === "code") out.push(`${b.label ? b.label + ": " : ""}${b.code}`, "");
    else if (b.type === "details") {
      for (const [k, v] of b.rows) if (v !== null && v !== undefined && String(v).trim() !== "") out.push(`${k}: ${b.htmlValues ? strip(String(v)) : v}`);
      if (b.total) out.push(`${b.total[0]}: ${b.total[1]}`);
      out.push("");
    } else if (b.type === "button") out.push(`${b.label}: ${b.href}`, "");
    else if (b.type === "note") out.push(`${b.title ? b.title + ": " : ""}${strip(b.html)}`, "");
    else if (b.type === "list") b.items.forEach((it, i) => out.push(`${b.ordered ? `${i + 1}.` : "-"} ${strip(it)}`)), out.push("");
    else if (b.type === "quote") out.push(`${b.author ? b.author + ": " : ""}"${b.text}"`, "");
  }
  out.push("DockNow");
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// ---------- Builder helpers (copy of the EMAIL BUILDERS helpers in api/index.ts) ----------

export type DnRenderedEmail = { subject: string; html: string; text: string };

export function dnRender(subject: string, o: DnEmailOptions): DnRenderedEmail {
  return { subject, html: dnEmail(o), text: dnEmailText(o) };
}

/** Escape any value for trusted-markup fields. */
export function dnEsc(value: unknown): string {
  return escapeHtml(String(value ?? ""));
}

export function dnIntlLocale(lang: DnEmailLocale): string {
  return lang === "es" ? "es-MX" : "en-US";
}

/** Date for emails: ISO dates/Date objects are formatted with Intl; already-human strings are kept. */
export function dnFmtDate(value: string | Date | null | undefined, lang: DnEmailLocale, weekday = true): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" && !/^\d{4}-\d{2}-\d{2}/.test(value)) return value;
  const d = value instanceof Date ? value : new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(dnIntlLocale(lang), {
    ...(weekday ? { weekday: "short" as const } : {}),
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function dnFmtDateTime(value: string | Date | null | undefined, lang: DnEmailLocale): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${d.toLocaleString(dnIntlLocale(lang), { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })} UTC`;
}

/** "$8,776.18" (or "MXN 8,776.18" when a currency code is given), grouped per locale. */
export function dnFmtMoney(amount: unknown, lang: DnEmailLocale, currency?: string | null): string {
  const n = Number(amount);
  const num = (Number.isFinite(n) ? n : 0).toLocaleString(dnIntlLocale(lang), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency ? `${currency} ${num}` : `$${num}`;
}

export function dnFirstName(fullName: string | null | undefined): string {
  const token = String(fullName ?? "").trim().split(/\s+/)[0];
  return (token || String(fullName ?? "")).trim();
}

export function dnHello(lang: DnEmailLocale, name?: string | null): string {
  const n = String(name ?? "").trim();
  if (lang === "es") return n ? `Hola ${n},` : "Hola,";
  return n ? `Hello ${n},` : "Hello,";
}

export const DN_SUPPORT_LINK = `<a href="mailto:support@docknow.app" style="color:#0369A1;text-decoration:none;">support@docknow.app</a>`;
