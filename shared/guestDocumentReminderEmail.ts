/**
 * Guest arrival-document reminder (tests). Production copy lives inline in api/index.ts
 * (guestDocumentReminderEmail) — never import this file from the API. Keep the copy in sync.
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

export type GuestDocumentReminderInput = {
  fullName: string;
  marinaName: string;
  bookingId: number;
  checkIn: string;
  checkOut: string;
  missingItems: Array<{ label: string; stepTitle?: string | null }>;
  arrivalUrl?: string;
  lang?: DnEmailLocale;
};

export type DnGuestDocReminderData = {
  fullName: string;
  marinaName: string;
  bookingId: number;
  checkIn: string;
  checkOut: string;
  missingItems: Array<{ label: string; stepTitle?: string | null }>;
  arrivalUrl?: string;
};
export function guestDocumentReminderEmail(d: DnGuestDocReminderData, lang: DnEmailLocale): DnRenderedEmail {
  const es = lang === "es";
  const n = d.missingItems.length;
  const url = d.arrivalUrl || `https://docknow.com/reservations/${d.bookingId}/arrival`;
  const dates = `${dnFmtDate(d.checkIn, lang)} → ${dnFmtDate(d.checkOut, lang)}`;
  return dnRender(
    es ? `Acción requerida — sube tus documentos de llegada para ${d.marinaName}` : `Action needed — upload arrival documents for ${d.marinaName}`,
    {
      locale: lang,
      eyebrow: es ? `Reserva #${d.bookingId}` : `Booking #${d.bookingId}`,
      title: es ? `Tu marina está esperando ${n} documento${n === 1 ? "" : "s"}` : `Your marina is waiting on ${n} document${n === 1 ? "" : "s"}`,
      preheader: es ? `${d.marinaName} necesita tus documentos para tu llegada (${dates}).` : `${d.marinaName} needs your documents before you arrive (${dates}).`,
      greeting: dnHello(lang, dnFirstName(d.fullName)),
      blocks: [
        {
          type: "p",
          html: es
            ? `Ya casi estás listo para llegar a <strong>${dnEsc(d.marinaName)}</strong>. Sube los documentos pendientes para que el equipo de la marina pueda aprobar tu estancia (${dnEsc(dates)}).`
            : `You're almost ready to arrive at <strong>${dnEsc(d.marinaName)}</strong>. Upload the remaining items below so the harbor team can approve your stay (${dnEsc(dates)}).`,
        },
        {
          type: "list",
          title: es ? "Pendientes" : "Still needed",
          items: d.missingItems.map(
            (it) => `<strong>${dnEsc(it.label)}</strong> <span style="font-size:12px;color:#64748B;">· ${dnEsc(it.stepTitle || (es ? "Documentos de llegada" : "Arrival documents"))}</span>`,
          ),
        },
        { type: "button", label: es ? "Subir documentos →" : "Upload documents →", href: url },
        { type: "p", muted: true, small: true, html: es ? "Carga segura · revisión en minutos · un solo enlace para toda tu tripulación" : "Secure upload · review in minutes · one link for your whole crew" },
        { type: "p", muted: true, small: true, html: es ? `¿Tienes preguntas? ${DN_SUPPORT_LINK}` : `Questions? ${DN_SUPPORT_LINK}` },
      ],
    },
  );
}

export function guestDocumentReminderSubject(input: GuestDocumentReminderInput): string {
  return guestDocumentReminderEmail(input, input.lang ?? "en").subject;
}

export function buildGuestDocumentReminderHtml(input: GuestDocumentReminderInput): string {
  return guestDocumentReminderEmail(input, input.lang ?? "en").html;
}
