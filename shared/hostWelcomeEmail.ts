/**
 * Host manager welcome email (scripts + tests). Production copy lives inline in api/index.ts
 * (hostManagerWelcomeEmail) — never import this file from the API. Keep the copy in sync.
 */
import {
  dnEsc,
  dnFirstName,
  dnFmtDate,
  dnHello,
  dnRender,
  DN_SUPPORT_LINK,
  type DnEmailBlock,
  type DnEmailLocale,
  type DnRenderedEmail,
} from "./emailLayout";

export type HostManagerWelcomeInput = {
  fullName: string;
  marinaName: string;
  role?: string;
  portalUrl?: string;
  listingUrl?: string;
  /** Defaults to Spanish (the original template's language). */
  lang?: DnEmailLocale;
};

export type DnHostManagerWelcomeData = { fullName: string; marinaName: string; portalUrl?: string; listingUrl?: string };
export function hostManagerWelcomeEmail(d: DnHostManagerWelcomeData, lang: DnEmailLocale): DnRenderedEmail {
  const es = lang === "es";
  const first = dnFirstName(d.fullName);
  const m = dnEsc(d.marinaName);
  const blocks: DnEmailBlock[] = [
    {
      type: "p",
      html: es
        ? `Te dimos acceso de <strong>gerente</strong> para <strong>${m}</strong>. Los visitantes ya pueden descubrir la marina y reservar desde DockNow. Tú operas calendario, amarres y documentos de llegada desde el portal.`
        : `You now have <strong>manager</strong> access for <strong>${m}</strong>. Transient boaters can discover the marina and book on DockNow. You run the calendar, slips and arrival documents from the portal.`,
    },
    { type: "button", label: es ? "Abrir el portal de anfitrión →" : "Open the host portal →", href: d.portalUrl || "https://docknow.com/host/login" },
    {
      type: "p",
      html: es
        ? "Entra con <strong>tu correo de trabajo</strong>. Te enviamos un código de 6 dígitos. No hay contraseña que recordar."
        : "Sign in with <strong>your work email</strong>. We send a 6-digit code. No password to remember.",
    },
    {
      type: "list",
      ordered: true,
      title: es ? "Desde el portal" : "From the portal",
      items: es
        ? ["<strong>Reservas</strong> — calendario, bloqueos y huéspedes", "<strong>Amarres</strong> — disponibilidad y tarifas por espacio", "<strong>Llegada</strong> — cabotaje, FMM y archivos"]
        : ["<strong>Bookings</strong> — calendar, blocks and guests", "<strong>Slips</strong> — availability and rates per slip", "<strong>Arrival</strong> — cabotage, FMM and files"],
    },
  ];
  if (d.listingUrl) blocks.push({ type: "button", secondary: true, label: es ? `${d.marinaName} en DockNow` : `${d.marinaName} on DockNow`, href: d.listingUrl });
  blocks.push({ type: "p", muted: true, small: true, html: es ? `¿Dudas? Escríbenos a ${DN_SUPPORT_LINK}.` : `Questions? Write us at ${DN_SUPPORT_LINK}.` });
  return dnRender(es ? `Bienvenida a DockNow, ${first} — ${d.marinaName}` : `Welcome to DockNow, ${first} — ${d.marinaName}`, {
    locale: lang,
    eyebrow: es ? "Portal de gerentes" : "Manager portal",
    title: es ? `${d.marinaName} ya está en DockNow` : `${d.marinaName} is on DockNow`,
    preheader: es ? "Tu acceso de gerente está listo. Sin contraseña." : "Your manager access is ready. No password needed.",
    greeting: dnHello(lang, first),
    blocks,
  });
}

export function hostManagerWelcomeSubject(input: HostManagerWelcomeInput): string {
  return hostManagerWelcomeEmail(input, input.lang ?? "es").subject;
}

export function buildHostManagerWelcomeHtml(input: HostManagerWelcomeInput): string {
  return hostManagerWelcomeEmail(input, input.lang ?? "es").html;
}

export function buildHostManagerWelcomeText(input: HostManagerWelcomeInput): string {
  return hostManagerWelcomeEmail(input, input.lang ?? "es").text;
}
