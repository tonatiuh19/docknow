/**
 * Persist BecomeHost wizard progress across refresh (localStorage).
 * Cleared on successful submit or explicit discard.
 */
import type { HostOnboardingFormData } from "@/store/slices/hostOnboardingSlice";

export const HOST_ONBOARDING_DRAFT_KEY = "docknow.hostOnboarding.draft.v1";

export type HostOnboardingDraft = {
  v: 1;
  savedAt: string;
  currentStep: number;
  formData: HostOnboardingFormData;
};

const EMPTY_MARKERS: Array<keyof HostOnboardingFormData> = [
  "name",
  "description",
  "city",
  "country",
  "address",
  "host_email",
  "contact_email",
];

export function isMeaningfulOnboardingDraft(
  draft: HostOnboardingDraft | null,
): boolean {
  if (!draft || draft.v !== 1 || !draft.formData) return false;
  if (draft.currentStep > 1) return true;
  return EMPTY_MARKERS.some((k) => String(draft.formData[k] || "").trim());
}

export function loadHostOnboardingDraft(): HostOnboardingDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(HOST_ONBOARDING_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HostOnboardingDraft;
    if (!parsed || parsed.v !== 1 || typeof parsed.formData !== "object") {
      return null;
    }
    const step = Number(parsed.currentStep);
    if (!Number.isInteger(step) || step < 1 || step > 10) return null;
    return {
      v: 1,
      savedAt: String(parsed.savedAt || ""),
      currentStep: step,
      formData: parsed.formData,
    };
  } catch {
    return null;
  }
}

export function saveHostOnboardingDraft(input: {
  currentStep: number;
  formData: HostOnboardingFormData;
}): void {
  if (typeof window === "undefined") return;
  const draft: HostOnboardingDraft = {
    v: 1,
    savedAt: new Date().toISOString(),
    currentStep: Math.min(10, Math.max(1, Math.floor(input.currentStep) || 1)),
    formData: input.formData,
  };
  if (!isMeaningfulOnboardingDraft(draft)) {
    clearHostOnboardingDraft();
    return;
  }
  try {
    window.localStorage.setItem(HOST_ONBOARDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Quota / private mode — ignore
  }
}

export function clearHostOnboardingDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HOST_ONBOARDING_DRAFT_KEY);
  } catch {
    // ignore
  }
}
