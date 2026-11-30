export type FmmConciergeStatus =
  | "draft"
  | "payment_pending"
  | "manifest_ready"
  | "submitted"
  | "authorized"
  | "fmm_ready"
  | "expired";

export type FmmCrewRole = "captain" | "crew" | "passenger";
export type FmmCrewSex = "male" | "female";
export type FmmTravelPurpose =
  | "turismo"
  | "tripulacion"
  | "negocios"
  | "transito"
  | "estudios"
  | "otro";
export type FmmEntryMode = "maritime" | "air" | "land";

export interface FmmCrewMember {
  id?: number;
  first_name?: string;
  last_name?: string;
  full_name: string;
  nationality: string;
  passport_number: string;
  date_of_birth?: string | null;
  sex?: FmmCrewSex | null;
  country_of_residence?: string | null;
  /** Q21B: when true, immigration_form_number is required */
  has_mexican_immigration_document?: boolean;
  immigration_form_number?: string | null;
  role: FmmCrewRole;
}

export interface InmPortEntry {
  port_code: string;
  port_name: string;
  inm_email: string;
  region: string;
}

export interface FmmConciergeSession {
  id: number;
  booking_id: number | null;
  user_id: number;
  marina_id: number;
  status: FmmConciergeStatus;
  port_of_entry_code: string | null;
  inm_port_email: string | null;
  vessel_name: string | null;
  vessel_registration: string | null;
  arrival_date: string | null;
  crew_count: number;
  destination_city: string | null;
  destination_state: string | null;
  stay_address: string | null;
  travel_purpose: FmmTravelPurpose | null;
  entry_mode: FmmEntryMode | null;
  manifest_file_url: string | null;
  banjercito_receipt_url: string | null;
  inm_authorization_url: string | null;
  fmm_document_url: string | null;
  concierge_tier: "self_serve" | "smart_verify" | "agent";
  attestation_accepted_at?: string | null;
  crew: FmmCrewMember[];
}

/** Cabo pilot for official FMM overlay product. */
export function isFmmOfficialPilotMarina(marina: {
  id?: number;
  slug?: string;
}): boolean {
  if (marina.slug === "igy-marina-cabo-san-lucas") return true;
  if (marina.id === 29) return true;
  return false;
}

export const FMM_TRAVEL_PURPOSE_OPTIONS: Array<{
  value: FmmTravelPurpose;
  label: string;
}> = [
  { value: "turismo", label: "Turismo / Tourism" },
  { value: "tripulacion", label: "Tripulación / Crew" },
  { value: "negocios", label: "Negocios / Business" },
  { value: "transito", label: "Tránsito / Transit" },
  { value: "estudios", label: "Estudios / Studies" },
  { value: "otro", label: "Otro / Other" },
];

export const FMM_ATTESTATION_TEXT =
  "I declare under penalty of perjury that all information I have provided here is correct and complete, and I am aware of the consequences of making false declarations to the authorities. I authorize DockNow to pre-fill the official Mexican FMM using this information for my use. I understand DockNow does not replace INM, and stamps/stay decisions are made only by Mexican immigration authorities.";

export interface FmmOcrResponse {
  crew: Array<Partial<FmmCrewMember>>;
  vessel_name?: string;
  vessel_registration?: string;
  destination_city?: string;
  destination_state?: string;
  stay_address?: string;
  travel_purpose?: FmmTravelPurpose;
  entry_mode?: FmmEntryMode;
  confidence: "high" | "medium" | "low";
  notes: string[];
}

/** INM port-of-entry directory (public emails from INM institutional directory). */
export const INM_PORT_DIRECTORY: InmPortEntry[] = [
  {
    port_code: "CABO",
    port_name: "Cabo San Lucas",
    inm_email: "BCS_cabosanlucas@inami.gob.mx",
    region: "Baja California Sur",
  },
  {
    port_code: "VALLARTA",
    port_name: "Nuevo Vallarta / Puerto Vallarta",
    inm_email: "NAY_nvallarta@inami.gob.mx",
    region: "Nayarit",
  },
  {
    port_code: "MAZATLAN",
    port_name: "Mazatlán",
    inm_email: "SIN_mazatlan@inami.gob.mx",
    region: "Sinaloa",
  },
  {
    port_code: "ENSENADA",
    port_name: "Ensenada",
    inm_email: "BC_ensenada@inami.gob.mx",
    region: "Baja California",
  },
  {
    port_code: "LA_PAZ",
    port_name: "La Paz",
    inm_email: "BCS_lapaz@inami.gob.mx",
    region: "Baja California Sur",
  },
  {
    port_code: "GUAYMAS",
    port_name: "Guaymas",
    inm_email: "SON_guaymas@inami.gob.mx",
    region: "Sonora",
  },
];

const CITY_PORT_MAP: Record<string, string> = {
  "cabo san lucas": "CABO",
  "puerto vallarta": "VALLARTA",
  vallarta: "VALLARTA",
  mazatlán: "MAZATLAN",
  mazatlan: "MAZATLAN",
  ensenada: "ENSENADA",
  "la paz": "LA_PAZ",
  guaymas: "GUAYMAS",
};

export function resolveInmPortForMarina(marina: {
  city?: string;
  state?: string;
  name?: string;
}): InmPortEntry {
  const cityKey = (marina.city || "").toLowerCase().trim();
  const code = CITY_PORT_MAP[cityKey];
  if (code) {
    const found = INM_PORT_DIRECTORY.find((p) => p.port_code === code);
    if (found) return found;
  }
  if ((marina.state || "").toLowerCase().includes("baja california sur")) {
    return INM_PORT_DIRECTORY.find((p) => p.port_code === "LA_PAZ")!;
  }
  return INM_PORT_DIRECTORY.find((p) => p.port_code === "ENSENADA")!;
}

export function isMexicoMarina(country?: string | null): boolean {
  if (!country) return false;
  const c = country.toLowerCase().trim();
  return c === "mexico" || c === "méxico" || c === "mx";
}

export const BANJERCITO_MARITIME_URL =
  "https://www.banjercito.com.mx/registroEmbarques/";

export const FMM_WIZARD_STEPS = [
  { id: "scan", label: "Smart Verify (optional)" },
  { id: "crew", label: "FMM crew fields" },
  { id: "vessel", label: "Vessel & stay" },
  { id: "attest", label: "Attestation" },
  { id: "download", label: "Download official FMM" },
  { id: "kit", label: "Optional arrival kit" },
] as const;

export const FMM_REQUIRED_CREW_FIELDS = [
  "first_name",
  "last_name",
  "nationality",
  "passport_number",
  "date_of_birth",
  "sex",
] as const;

export function crewDisplayName(member: FmmCrewMember): string {
  if (member.first_name || member.last_name) {
    return [member.first_name, member.last_name].filter(Boolean).join(" ");
  }
  return member.full_name;
}

export function fmmStatusLabel(status: FmmConciergeStatus): string {
  const labels: Record<FmmConciergeStatus, string> = {
    draft: "In progress",
    payment_pending: "Awaiting payment receipt",
    manifest_ready: "Manifest ready",
    submitted: "Submitted to INM",
    authorized: "Authorization received",
    fmm_ready: "FMM Ready",
    expired: "Expired",
  };
  return labels[status] || status;
}

export function fmmStatusColor(
  status: FmmConciergeStatus,
): "green" | "yellow" | "red" | "gray" {
  if (status === "fmm_ready" || status === "authorized") return "green";
  if (status === "manifest_ready" || status === "submitted") return "yellow";
  if (status === "expired") return "red";
  return "gray";
}
