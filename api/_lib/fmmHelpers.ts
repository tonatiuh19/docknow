import {
  isMexicoMarina,
  resolveInmPortForMarina,
  crewDisplayName,
  fmmStatusColor,
  fmmStatusLabel,
  type FmmConciergeSession,
} from "./fmm.js";
import { isCrewMemberComplete } from "./fmmOcr.js";

export function isFmmConciergeStep(
  step: { external_validation?: { mode?: string } | null; title?: string },
  marinaCountry?: string | null,
): boolean {
  return (
    step.external_validation?.mode === "fmm_concierge" ||
    (isMexicoMarina(marinaCountry) &&
      String(step.title || "")
        .toLowerCase()
        .includes("fmm"))
  );
}

/** Session has enough data that guest can download docs without re-entering wizard. */
export function isFmmArrivalPacketReady(
  session: FmmConciergeSession | null | undefined,
): boolean {
  if (!session) return false;
  if (
    session.status === "fmm_ready" ||
    session.status === "authorized" ||
    session.status === "submitted"
  ) {
    return true;
  }
  if (!session.attestation_accepted_at) return false;
  if (!session.crew?.length) return false;
  if (!session.crew.every(isCrewMemberComplete)) return false;
  return Boolean(
    session.vessel_name?.trim() &&
      session.vessel_registration?.trim() &&
      session.arrival_date &&
      session.travel_purpose &&
      session.destination_city?.trim() &&
      session.stay_address?.trim(),
  );
}

export {
  isMexicoMarina,
  resolveInmPortForMarina,
  crewDisplayName,
  fmmStatusColor,
  fmmStatusLabel,
};
