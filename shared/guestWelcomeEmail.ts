/**
 * Guest client welcome email (scripts + tests). Production copy lives inline in api/index.ts
 * (guestClientWelcomeEmail) — never import this file from the API. Keep the copy in sync.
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

export type GuestClientWelcomeInput = {
  fullName: string;
  marinaName: string;
  loginUrl?: string;
  listingUrl?: string;
  lang?: DnEmailLocale;
};

export type DnGuestClientWelcomeData = { fullName: string; marinaName: string; loginUrl?: string; listingUrl?: string };
export function guestClientWelcomeEmail(d: DnGuestClientWelcomeData, lang: DnEmailLocale): DnRenderedEmail {
  const es = lang === "es";
  const first = dnFirstName(d.fullName);
  const m = dnEsc(d.marinaName);
  const blocks: DnEmailBlock[] = [
    {
      type: "p",
      html: es
        ? `El equipo de <strong>${m}</strong> te agregó como <strong>huésped de DockNow</strong>. Puedes reservar estancias, compartir documentos de llegada y tener el perfil de tu barco en un solo lugar.`
        : `The team at <strong>${m}</strong> added you as a <strong>DockNow guest</strong>. You can book stays, share arrival documents and keep your boat profile in one place.`,
    },
    { type: "button", label: es ? "Abrir DockNow →" : "Open DockNow →", href: d.loginUrl || "https://docknow.com" },
    {
      type: "p",
      html: es ? "Entra con <strong>este correo</strong>. Te enviamos un código de 6 dígitos. Sin contraseñas que recordar." : "Sign in with <strong>this email</strong>. We send a 6-digit code. No password to remember.",
    },
    {
      type: "list",
      items: es
        ? [`<strong>Reserva estancias</strong> — reserva espacios en ${m}`, "<strong>Llegada</strong> — seguro, FMM y archivos", "<strong>Reservas</strong> — sigue tus viajes en un solo lugar"]
        : [`<strong>Book stays</strong> — reserve slips at ${m}`, "<strong>Arrival</strong> — insurance, FMM and files", "<strong>Reservations</strong> — track trips in one inbox"],
    },
  ];
  if (d.listingUrl) blocks.push({ type: "button", secondary: true, label: es ? `Ver ${d.marinaName} en DockNow` : `View ${d.marinaName} on DockNow`, href: d.listingUrl });
  blocks.push({ type: "p", muted: true, small: true, html: es ? `¿Tienes preguntas? Escríbenos a ${DN_SUPPORT_LINK}.` : `Questions? Write us at ${DN_SUPPORT_LINK}.` });
  return dnRender(es ? `Bienvenido a DockNow, ${first} — ${d.marinaName}` : `Welcome to DockNow, ${first} — ${d.marinaName}`, {
    locale: lang,
    eyebrow: es ? "Cuenta de huésped" : "Guest account",
    title: es ? "Bienvenido a DockNow" : "Welcome to DockNow",
    preheader: es ? `Ya estás registrado en ${d.marinaName}. Entra con tu correo, sin contraseña.` : `You're on the list at ${d.marinaName}. Sign in with your email, no password.`,
    greeting: dnHello(lang, first),
    blocks,
  });
}

export function guestClientWelcomeSubject(input: GuestClientWelcomeInput): string {
  return guestClientWelcomeEmail(input, input.lang ?? "en").subject;
}

export function buildGuestClientWelcomeHtml(input: GuestClientWelcomeInput): string {
  return guestClientWelcomeEmail(input, input.lang ?? "en").html;
}
