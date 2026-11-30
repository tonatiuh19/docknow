import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { FmmCrewMember, FmmTravelPurpose } from "./fmm.js";

export interface FmmPdfSessionInput {
  vessel_name: string;
  vessel_registration?: string;
  arrival_date: string;
  port_name: string;
  inm_port_email?: string;
  destination_city?: string | null;
  destination_state?: string | null;
  stay_address?: string | null;
  travel_purpose?: FmmTravelPurpose | null;
  entry_mode?: "maritime" | "air" | "land";
}

const TRAVEL_MARK: Record<
  FmmTravelPurpose,
  { entry: { x: number; y: number }; stub: { x: number; y: number } }
> = {
  turismo: { entry: { x: 38, y: 355 }, stub: { x: 37, y: 92 } },
  negocios: { entry: { x: 71, y: 355 }, stub: { x: 65, y: 92 } },
  transito: { entry: { x: 112, y: 355 }, stub: { x: 155, y: 102 } },
  otro: { entry: { x: 38, y: 340 }, stub: { x: 97, y: 91 } },
  tripulacion: { entry: { x: 72, y: 340 }, stub: { x: 119, y: 91 } },
  estudios: { entry: { x: 112, y: 340 }, stub: { x: 155, y: 92 } },
};

function resolveTemplatePath(): string {
  const candidates: string[] = [];
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    candidates.push(path.join(here, "assets", "FMMfrenteyvuelta.pdf"));
  } catch {
    /* CJS fallback */
  }
  candidates.push(
    path.join(process.cwd(), "api", "assets", "FMMfrenteyvuelta.pdf"),
    path.join(process.cwd(), "api", "_lib", "assets", "FMMfrenteyvuelta.pdf"),
    path.join(process.cwd(), "shared", "assets", "FMMfrenteyvuelta.pdf"),
    path.join(process.cwd(), "docs", "FMMfrenteyvuelta.pdf"),
  );
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(
    "Official FMM template not found (api/assets/FMMfrenteyvuelta.pdf)",
  );
}

function formatDobParts(iso?: string | null): {
  day: string;
  month: string;
  year: string;
} {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) {
    return { day: "", month: "", year: "" };
  }
  const [year, month, day] = iso.slice(0, 10).split("-");
  return { day, month, year };
}

function splitName(member: FmmCrewMember): { first: string; last: string } {
  if (member.first_name || member.last_name) {
    return {
      first: (member.first_name || "").trim(),
      last: (member.last_name || "").trim(),
    };
  }
  const parts = (member.full_name || "").trim().split(/\s+/);
  if (parts.length <= 1) return { first: parts[0] || "", last: "" };
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

function clip(text: string, max: number): string {
  const t = (text || "").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}.`;
}

/** WinAnsi-safe uppercase for Helvetica. */
export function pdfSafeText(text: string, max = 48): string {
  return clip(
    (text || "")
      .normalize("NFC")
      .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "")
      .toUpperCase(),
    max,
  );
}

async function drawMark(
  page: ReturnType<PDFDocument["getPages"]>[number],
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  x: number,
  y: number,
) {
  page.drawText("X", {
    x,
    y,
    size: 9,
    font,
    color: rgb(0.05, 0.05, 0.15),
  });
}

async function overlayCrewOnPage(
  page: ReturnType<PDFDocument["getPages"]>[number],
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  member: FmmCrewMember,
  session: FmmPdfSessionInput,
) {
  const { first, last } = splitName(member);
  const dob = formatDobParts(member.date_of_birth);
  const destination = [session.destination_city, session.destination_state]
    .filter(Boolean)
    .join(", ");
  const mode = session.entry_mode || "maritime";
  const cardNo =
    member.has_mexican_immigration_document && member.immigration_form_number
      ? member.immigration_form_number
      : "";

  const draw = (text: string, x: number, y: number, size = 7.5, max = 48) => {
    const value = pdfSafeText(text, max);
    if (!value) return;
    page.drawText(value, {
      x,
      y,
      size,
      font,
      color: rgb(0.05, 0.05, 0.15),
    });
  };

  // ── TOP: REGISTRO DE ENTRADA ──────────────────────────────────────────
  draw(first, 34, 622, 8, 28);
  draw(last, 152, 622, 8, 28);
  draw(member.nationality || "", 270, 622, 7.5, 18);
  draw(dob.day, 40, 594, 8, 2);
  draw(dob.month, 68, 594, 8, 2);
  draw(dob.year, 98, 594, 8, 4);
  if (member.sex === "female") await drawMark(page, font, 152, 590);
  if (member.sex === "male") await drawMark(page, font, 210, 590);
  draw(member.passport_number || "", 270, 594, 8, 16);
  draw(
    member.country_of_residence || member.nationality || "",
    34,
    558,
    7.5,
    36,
  );
  draw(cardNo, 195, 558, 7.5, 28);

  if (mode === "air") await drawMark(page, font, 38, 532);
  if (mode === "maritime") await drawMark(page, font, 82, 532);
  if (mode === "land") await drawMark(page, font, 154, 532);

  draw(session.vessel_name || "", 225, 525, 7, 26);
  draw(session.vessel_registration || "", 34, 502, 7.5, 28);
  draw(destination, 180, 502, 6.5, 36);
  draw(session.stay_address || "", 34, 472, 6.5, 70);

  if (session.arrival_date && /^\d{4}-\d{2}-\d{2}/.test(session.arrival_date)) {
    const [ay, am, ad] = session.arrival_date.slice(0, 10).split("-");
    draw(ad, 205, 428, 8, 2);
    draw(am, 240, 428, 8, 2);
    draw(ay, 285, 428, 8, 4);
  }

  if (session.travel_purpose && TRAVEL_MARK[session.travel_purpose]) {
    const mark = TRAVEL_MARK[session.travel_purpose].entry;
    await drawMark(page, font, mark.x, mark.y);
  }

  // ── BOTTOM STUB ───────────────────────────────────────────────────────
  draw(first, 35, 188, 7, 26);
  draw(last, 150, 188, 7, 26);
  draw(member.nationality || "", 270, 188, 6.5, 16);
  draw(dob.day, 40, 170, 7, 2);
  draw(dob.month, 68, 170, 7, 2);
  draw(dob.year, 98, 170, 7, 4);
  if (member.sex === "female") await drawMark(page, font, 152, 174);
  if (member.sex === "male") await drawMark(page, font, 210, 174);
  draw(member.passport_number || "", 270, 170, 7, 14);

  if (mode === "air") await drawMark(page, font, 38, 155);
  if (mode === "maritime") await drawMark(page, font, 74, 155);
  if (mode === "land") await drawMark(page, font, 138, 155);

  draw(session.vessel_name || "", 195, 151, 6, 28);
  draw(session.vessel_registration || "", 34, 133, 6.5, 36);

  if (session.travel_purpose && TRAVEL_MARK[session.travel_purpose]) {
    const mark = TRAVEL_MARK[session.travel_purpose].stub;
    await drawMark(page, font, mark.x, mark.y);
  }

  page.drawText(
    "Pre-filled by DockNow — verify vs passport; sign & present to INM.",
    {
      x: 28,
      y: 8,
      size: 5,
      font,
      color: rgb(0.35, 0.35, 0.4),
    },
  );
}

/** Official FMM front template — one page per crew member. */
export async function generateFmmPdfPacket(
  session: FmmPdfSessionInput,
  crew: FmmCrewMember[],
): Promise<Buffer> {
  const templateBytes = new Uint8Array(fs.readFileSync(resolveTemplatePath()));
  const template = await PDFDocument.load(templateBytes, {
    ignoreEncryption: true,
  });
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);

  const members = crew.length > 0 ? crew : [];
  if (members.length === 0) {
    const blank = out.addPage([396.85, 754.015]);
    blank.drawText("No crew members to generate FMM forms.", {
      x: 40,
      y: 700,
      size: 11,
      font,
    });
  } else {
    for (const member of members) {
      const [copied] = await out.copyPages(template, [0]);
      out.addPage(copied);
      const page = out.getPages()[out.getPageCount() - 1];
      await overlayCrewOnPage(page, font, member, session);
    }
  }

  const bytes = await out.save();
  return Buffer.from(bytes);
}

export function buildFmmPdfFilename(
  vesselName: string,
  crewCount: number,
): string {
  const token = vesselName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 16);
  return `FMM_OFICIAL_${token}_${crewCount}CREW.pdf`;
}

/** Shared completeness check for PDF generation readiness. */
export function normalizeFmmDate(value?: string | Date | null): string {
  if (!value) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export function isFmmPdfSessionReady(
  session: FmmPdfSessionInput,
  crew: FmmCrewMember[],
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!session.vessel_name?.trim()) errors.push("vessel_name required");
  if (!session.vessel_registration?.trim()) {
    errors.push("vessel_registration required");
  }
  if (!normalizeFmmDate(session.arrival_date)) {
    errors.push("valid arrival_date required");
  }
  if (!session.destination_city?.trim() || !session.destination_state?.trim()) {
    errors.push("destination city and state required");
  }
  if (!session.stay_address?.trim()) errors.push("stay_address required");
  if (!session.travel_purpose) errors.push("travel_purpose required");
  if (!crew.length) errors.push("at least one crew member required");
  return { ok: errors.length === 0, errors };
}
