import type { FmmCrewMember, FmmCrewSex, FmmTravelPurpose } from "./fmm.js";

export interface FmmOcrCrewResult {
  first_name?: string;
  last_name?: string;
  full_name?: string;
  nationality?: string;
  passport_number?: string;
  date_of_birth?: string;
  sex?: FmmCrewSex;
  country_of_residence?: string;
}

export interface FmmOcrParseResult {
  crew: FmmOcrCrewResult[];
  vessel_name?: string;
  vessel_registration?: string;
  destination_city?: string;
  destination_state?: string;
  stay_address?: string;
  travel_purpose?: FmmTravelPurpose;
  entry_mode?: "maritime" | "air" | "land";
  confidence: "high" | "medium" | "low";
  notes: string[];
}

function normalizeDate(raw: string): string | undefined {
  const slash = raw.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if (slash) {
    let [, a, b, y] = slash;
    let year = y.length === 2 ? `20${y}` : y;
    const month = a.padStart(2, "0");
    const day = b.padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  return undefined;
}

function parseMrzLine(text: string): FmmOcrCrewResult | null {
  const lines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (let i = 0; i < lines.length - 1; i++) {
    const line1 = lines[i];
    const line2 = lines[i + 1];
    if (!line1.startsWith("P<") || line2.length < 28) continue;

    const namePart = line1.slice(5);
    const [rawLast, rawFirst] = namePart.split("<<");
    const lastName = (rawLast || "").replace(/</g, " ").trim();
    const firstName = (rawFirst || "").replace(/</g, " ").trim();
    const passport = line2.slice(0, 9).replace(/</g, "").trim();
    const nationality = line2.slice(10, 13).replace(/</g, "").trim();
    const dobRaw = line2.slice(13, 19);

    if (!passport || dobRaw.length !== 6) continue;

    const yy = dobRaw.slice(0, 2);
    const mm = dobRaw.slice(2, 4);
    const dd = dobRaw.slice(4, 6);
    const year = Number(yy) > 30 ? `19${yy}` : `20${yy}`;

    return {
      first_name: firstName,
      last_name: lastName,
      full_name: `${firstName} ${lastName}`.trim(),
      nationality,
      passport_number: passport,
      date_of_birth: `${year}-${mm}-${dd}`,
    };
  }

  return null;
}

function extractPassportNumber(text: string): string | undefined {
  const labeled = text.match(
    /(?:passport|pasaporte)\s*(?:no\.?|number|#)?\s*:?\s*([A-Z0-9]{6,12})/i,
  );
  if (labeled) return labeled[1].toUpperCase();

  const standalone = text.match(/\b([A-Z]{1,2}\d{6,9})\b/);
  return standalone?.[1];
}

const LABEL_WORDS = new Set([
  "first",
  "middle",
  "name",
  "names",
  "surname",
  "surnames",
  "apellido",
  "apellidos",
  "nombre",
  "nombres",
  "nationality",
  "nacionalidad",
]);

function isLikelyLabelValue(value: string): boolean {
  const normalized = value.toLowerCase().trim();
  if (!normalized || normalized.length < 2) return true;
  const words = normalized.split(/\s+/);
  if (words.length === 1 && LABEL_WORDS.has(words[0])) return true;
  if (normalized.includes("first") && normalized.includes("name")) return true;
  return false;
}

function extractNames(text: string): { first?: string; last?: string } {
  const first = text.match(
    /(?:first(?:\s*\(&\s*middle\)\s*)?name(?:\(s\))?|nombre(?:\(s\)?))[^:\n]*:\s*([A-Za-zÀ-ÿ\s'-]{2,40})/i,
  );
  const surname = text.match(
    /(?:surname|apellido(?:\(s\)?))[^:\n]*:\s*([A-Za-zÀ-ÿ\s'-]{2,40})/i,
  );

  const firstName = first?.[1]?.trim();
  const lastName = surname?.[1]?.trim();

  return {
    first: firstName && !isLikelyLabelValue(firstName) ? firstName : undefined,
    last: lastName && !isLikelyLabelValue(lastName) ? lastName : undefined,
  };
}

function extractNationality(text: string): string | undefined {
  const match = text.match(
    /(?:nationality|nacionalidad)\s*[\/:]?\s*([A-Za-zÀ-ÿ\s]{2,30})/i,
  );
  return match?.[1]?.trim();
}

function extractSex(text: string): FmmCrewSex | undefined {
  if (/\b(masculino|male)\b/i.test(text)) return "male";
  if (/\b(femenino|female)\b/i.test(text)) return "female";
  return undefined;
}

function extractVessel(text: string): {
  name?: string;
  registration?: string;
} {
  const name = text.match(
    /(?:airline or vessel name|embarcaci[oó]n|vessel name)[^:\n]*:\s*([A-Za-z0-9\s'-]{2,60})/i,
  );
  const reg = text.match(
    /(?:flight or vessel registration|matr[ií]cula)[^:\n]*:\s*([A-Z0-9-]{3,20})/i,
  );
  return {
    name: name?.[1]?.trim(),
    registration: reg?.[1]?.trim(),
  };
}

function extractDestination(text: string): {
  city?: string;
  state?: string;
  address?: string;
} {
  const dest = text.match(
    /(?:city of destination|ciudad de destino)[^\n]*?([A-Za-zÀ-ÿ\s,]{3,80})/i,
  );
  const address = text.match(
    /(?:address in mexico|domicilio en m[eé]xico)[^\n]*?([A-Za-zÀ-ÿ0-9\s,#.-]{5,120})/i,
  );
  const parts = dest?.[1]?.split(",").map((p) => p.trim()) || [];
  return {
    city: parts[0],
    state: parts[1],
    address: address?.[1]?.trim(),
  };
}

function detectTravelPurpose(text: string): FmmTravelPurpose | undefined {
  if (/\btripulaci[oó]n\b/i.test(text)) return "tripulacion";
  if (/\bturismo\b/i.test(text)) return "turismo";
  if (/\bnegocios\b/i.test(text)) return "negocios";
  if (/\btr[aá]nsito\b/i.test(text)) return "transito";
  if (/\bestudios\b/i.test(text)) return "estudios";
  return undefined;
}

function detectEntryMode(
  text: string,
): "maritime" | "air" | "land" | undefined {
  if (/\bmar[ií]tima|maritime\b/i.test(text)) return "maritime";
  if (/\ba[eé]rea|air\b/i.test(text)) return "air";
  if (/\bterrestre|land\b/i.test(text)) return "land";
  return undefined;
}

/** Parse extracted document text (PDF text layer or OCR output) into FMM fields. */
export function parseFmmDocumentText(text: string): FmmOcrParseResult {
  const notes: string[] = [];
  const normalized = text.replace(/\r/g, "\n");

  if (!normalized.trim()) {
    return {
      crew: [],
      confidence: "low",
      notes: [
        "No readable text found. Upload a text-based PDF or a clear passport/FMM photo.",
      ],
    };
  }

  const mrz = parseMrzLine(normalized);
  const names = extractNames(normalized);
  const dobMatch = normalized.match(
    /(?:date of birth|fecha de nacimiento)\s*[\/:]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})/i,
  );
  const passport = extractPassportNumber(normalized);
  const nationality = extractNationality(normalized);
  const sex = extractSex(normalized);
  const vessel = extractVessel(normalized);
  const destination = extractDestination(normalized);
  const travelPurpose = detectTravelPurpose(normalized);
  const entryMode = detectEntryMode(normalized);

  const crewMember: FmmOcrCrewResult = {
    ...(mrz || {}),
    first_name: mrz?.first_name || names.first,
    last_name: mrz?.last_name || names.last,
    full_name:
      mrz?.full_name ||
      [names.first, names.last].filter(Boolean).join(" ") ||
      undefined,
    passport_number: mrz?.passport_number || passport,
    nationality: mrz?.nationality || nationality,
    date_of_birth:
      mrz?.date_of_birth || (dobMatch ? normalizeDate(dobMatch[1]) : undefined),
    sex,
  };

  const filledFields = Object.values(crewMember).filter(Boolean).length;
  let confidence: FmmOcrParseResult["confidence"] = "low";
  if (filledFields >= 5) confidence = "high";
  else if (filledFields >= 2) confidence = "medium";

  const hasRealCrewData = Boolean(
    crewMember.passport_number ||
      (crewMember.first_name &&
        crewMember.last_name &&
        !isLikelyLabelValue(crewMember.first_name)),
  );

  if (!hasRealCrewData) {
    if (/FORMA MIGRATORIA M[ÚU]LTIPLE/i.test(normalized)) {
      notes.push(
        "This appears to be a blank FMM template — upload a completed form or passport instead.",
      );
    } else {
      notes.push(
        "Could not extract crew fields. Try a passport photo with MRZ visible or a completed FMM scan.",
      );
    }
    return {
      crew: [],
      vessel_name: vessel.name,
      vessel_registration: vessel.registration,
      destination_city: destination.city,
      destination_state: destination.state,
      stay_address: destination.address,
      travel_purpose: travelPurpose,
      entry_mode: entryMode,
      confidence: "low",
      notes,
    };
  }

  if (confidence !== "high") {
    notes.push("Review auto-filled fields before saving.");
  }

  return {
    crew: [crewMember],
    vessel_name: vessel.name,
    vessel_registration: vessel.registration,
    destination_city: destination.city,
    destination_state: destination.state,
    stay_address: destination.address,
    travel_purpose: travelPurpose,
    entry_mode: entryMode,
    confidence,
    notes,
  };
}

export function mergeOcrIntoCrewMember(
  existing: FmmCrewMember,
  ocr: FmmOcrCrewResult,
): FmmCrewMember {
  return {
    ...existing,
    first_name: existing.first_name || ocr.first_name || "",
    last_name: existing.last_name || ocr.last_name || "",
    full_name:
      existing.full_name ||
      ocr.full_name ||
      [ocr.first_name, ocr.last_name].filter(Boolean).join(" "),
    nationality:
      existing.nationality || ocr.nationality || existing.nationality,
    passport_number:
      existing.passport_number ||
      ocr.passport_number ||
      existing.passport_number,
    date_of_birth:
      existing.date_of_birth || ocr.date_of_birth || existing.date_of_birth,
    sex: existing.sex || ocr.sex,
    country_of_residence:
      existing.country_of_residence ||
      ocr.country_of_residence ||
      existing.country_of_residence,
  };
}

export function isCrewMemberComplete(member: FmmCrewMember): boolean {
  const hasName =
    Boolean(member.first_name?.trim()) &&
    Boolean(member.last_name?.trim() || member.full_name?.includes(" "));
  const cardOk =
    !member.has_mexican_immigration_document ||
    Boolean(member.immigration_form_number?.trim());
  return Boolean(
    hasName &&
      member.nationality?.trim() &&
      member.country_of_residence?.trim() &&
      member.passport_number?.trim() &&
      member.date_of_birth?.trim() &&
      member.sex &&
      cardOk,
  );
}
