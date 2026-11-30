import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import {
  HOST_ONBOARDING_DRAFT_KEY,
  clearHostOnboardingDraft,
  isMeaningfulOnboardingDraft,
  loadHostOnboardingDraft,
  saveHostOnboardingDraft,
} from "./hostOnboardingDraft";
import type { HostOnboardingFormData } from "@/store/slices/hostOnboardingSlice";

const emptyForm = (): HostOnboardingFormData =>
  ({
    business_type_id: 1,
    name: "",
    description: "",
    price_per_day: "",
    address: "",
    city: "",
    state: "",
    country: "",
    postal_code: "",
    latitude: "",
    longitude: "",
    total_slips: "",
    max_boat_length_meters: "",
    max_boat_draft_meters: "",
    has_fuel_dock: false,
    has_pump_out: false,
    has_haul_out: false,
    has_boat_ramp: false,
    has_dry_storage: false,
    has_live_aboard: false,
    accepts_transients: true,
    accepts_megayachts: false,
    amenity_ids: [],
    seabed_type_id: 0,
    seabed_depth_meters: "",
    seabed_description: "",
    seabed_notes: "",
    cover_image_url: "",
    gallery_image_urls: [],
    temp_upload_id: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    website_url: "",
    host_name: "",
    host_email: "",
    host_phone: "",
    company_name: "",
  }) as HostOnboardingFormData;

describe("hostOnboardingDraft", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not persist empty step-1 drafts", () => {
    saveHostOnboardingDraft({ currentStep: 1, formData: emptyForm() });
    expect(store.has(HOST_ONBOARDING_DRAFT_KEY)).toBe(false);
    expect(loadHostOnboardingDraft()).toBeNull();
  });

  it("persists and restores a meaningful draft", () => {
    const form = { ...emptyForm(), name: "Bay Marina", city: "Cabo" };
    saveHostOnboardingDraft({ currentStep: 3, formData: form });
    const loaded = loadHostOnboardingDraft();
    expect(loaded?.currentStep).toBe(3);
    expect(loaded?.formData.name).toBe("Bay Marina");
    expect(isMeaningfulOnboardingDraft(loaded)).toBe(true);
  });

  it("clears draft", () => {
    saveHostOnboardingDraft({
      currentStep: 2,
      formData: { ...emptyForm(), name: "X" },
    });
    clearHostOnboardingDraft();
    expect(loadHostOnboardingDraft()).toBeNull();
  });

  it("rejects corrupt / wrong-version JSON", () => {
    store.set(HOST_ONBOARDING_DRAFT_KEY, '{"v":2}');
    expect(loadHostOnboardingDraft()).toBeNull();
    store.set(HOST_ONBOARDING_DRAFT_KEY, "not-json");
    expect(loadHostOnboardingDraft()).toBeNull();
  });
});
