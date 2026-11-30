import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import {
  ONBOARDING_AMENITY_IDS,
  ONBOARDING_BUSINESS_TYPE_IDS,
  ONBOARDING_SEABED_TYPE_IDS,
  buildMarinaRegistrationPayload,
  filterKnownAmenityIds,
  isUnresolvedLocalImageUrl,
  marinaRegistrationMissingRequired,
  marinaRegistrationPayloadIssues,
  normalizeBusinessTypeId,
  normalizeSeabedTypeId,
  type MarinaOnboardingFormLike,
} from "./marinaRegistration";

const baseForm = (): MarinaOnboardingFormLike => ({
  business_type_id: 1,
  name: "Sunset Harbour Marina",
  description:
    "A premier full-service marina with wet slips, fuel, and amenities for visiting yachts.",
  price_per_day: "85",
  address: "1234 Marina Boulevard",
  city: "Miami",
  state: "Florida",
  country: "United States",
  postal_code: "33101",
  latitude: "25.774200",
  longitude: "-80.190300",
  total_slips: "120",
  max_boat_length_meters: "46",
  max_boat_draft_meters: "3.5",
  has_fuel_dock: true,
  has_pump_out: true,
  has_haul_out: false,
  has_boat_ramp: true,
  has_dry_storage: false,
  has_live_aboard: true,
  accepts_transients: true,
  accepts_megayachts: true,
  amenity_ids: [1, 2, 3],
  seabed_type_id: 1,
  seabed_depth_meters: "12.5",
  seabed_description: "Sandy bottom",
  seabed_notes: "Good holding",
  cover_image_url: "https://cdn.example/cover.jpg",
  gallery_image_urls: ["https://cdn.example/g1.jpg"],
  temp_upload_id: "marina-temp-1",
  contact_name: "Carlos Navarro",
  contact_email: "dock@sunsetharbour.com",
  contact_phone: "+1 305 555 0198",
  website_url: "https://sunsetharbour.com",
  host_name: "Felix Gomez",
  host_email: "host@example.com",
  host_phone: "+1 305 555 0100",
  company_name: "Sunset Harbour LLC",
});

describe("buildMarinaRegistrationPayload", () => {
  it("maps a complete form to API types (numbers + optional trim)", () => {
    const payload = buildMarinaRegistrationPayload(baseForm());
    expect(payload.host_name).toBe("Felix Gomez");
    expect(payload.price_per_day).toBe(85);
    expect(payload.latitude).toBeCloseTo(25.7742);
    expect(payload.longitude).toBeCloseTo(-80.1903);
    expect(payload.total_slips).toBe(120);
    expect(payload.seabed_type_id).toBe(1);
    expect(payload.amenity_ids).toEqual([1, 2, 3]);
    expect(payload.accepts_transients).toBe(true);
    expect(marinaRegistrationMissingRequired(payload, "api")).toEqual([]);
    expect(marinaRegistrationPayloadIssues(payload)).toEqual([]);
  });

  it("supports Harbor business_type_id=5 (schema addition)", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      business_type_id: 5,
    });
    expect(payload.business_type_id).toBe(5);
  });

  it("falls back invalid business_type_id to Full Service (1)", () => {
    expect(normalizeBusinessTypeId(99)).toBe(1);
    expect(
      buildMarinaRegistrationPayload({ ...baseForm(), business_type_id: 0 })
        .business_type_id,
    ).toBe(1);
  });

  it("omits seabed when type is 0 / skip", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      seabed_type_id: 0,
    });
    expect(payload.seabed_type_id).toBeUndefined();
  });

  it("drops unknown amenity ids (FK-safe)", () => {
    expect(filterKnownAmenityIds([1, 99, "2", 3.5, null])).toEqual([1, 2]);
  });

  it("rejects unknown seabed type ids", () => {
    expect(normalizeSeabedTypeId(9)).toBeUndefined();
    expect(normalizeSeabedTypeId(-1)).toBeUndefined();
  });

  it("allows equator / prime meridian (lat/lng = 0) — was rejected by !latitude", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      latitude: "0",
      longitude: "0",
    });
    expect(payload.latitude).toBe(0);
    expect(payload.longitude).toBe(0);
    expect(marinaRegistrationMissingRequired(payload, "api")).toEqual([]);
  });

  it("flags NaN / empty coords as missing", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      latitude: "",
      longitude: "abc",
    });
    expect(marinaRegistrationMissingRequired(payload, "api")).toEqual(
      expect.arrayContaining(["latitude", "longitude"]),
    );
  });

  it("flags out-of-range coords", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      latitude: "95",
      longitude: "-200",
    });
    expect(marinaRegistrationPayloadIssues(payload)).toEqual(
      expect.arrayContaining(["latitude_range", "longitude_range"]),
    );
  });

  it("flags unresolved blob cover / gallery URLs", () => {
    expect(isUnresolvedLocalImageUrl("blob:http://localhost/x")).toBe(true);
    const payload = buildMarinaRegistrationPayload(
      { ...baseForm(), cover_image_url: "" },
      {
        cover_image_url: "blob:http://localhost/x",
        gallery_image_urls: ["data:image/png;base64,abc"],
      },
    );
    expect(marinaRegistrationPayloadIssues(payload)).toEqual(
      expect.arrayContaining([
        "cover_image_unresolved",
        "gallery_unresolved",
      ]),
    );
  });

  it("UI required set is stricter than API (contact + price + slips)", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      contact_name: "",
      contact_email: "",
      price_per_day: "",
      total_slips: "0",
    });
    expect(marinaRegistrationMissingRequired(payload, "api")).toEqual([]);
    expect(marinaRegistrationMissingRequired(payload, "ui")).toEqual(
      expect.arrayContaining([
        "contact_name",
        "contact_email",
        "price_per_day",
        "total_slips",
      ]),
    );
  });

  it("empty optional strings become undefined (not empty string)", () => {
    const payload = buildMarinaRegistrationPayload({
      ...baseForm(),
      state: "  ",
      host_phone: "",
      website_url: "   ",
    });
    expect(payload.state).toBeUndefined();
    expect(payload.host_phone).toBeUndefined();
    expect(payload.website_url).toBeUndefined();
  });

  it("accepts_transients defaults true when omitted-like falsey form uses explicit false", () => {
    expect(
      buildMarinaRegistrationPayload({
        ...baseForm(),
        accepts_transients: false,
      }).accepts_transients,
    ).toBe(false);
  });
});

describe("catalog ↔ schema parity (new Harbor / seabed / amenities)", () => {
  const schema = readFileSync(
    join(process.cwd(), "database/schema.sql"),
    "utf8",
  );

  it("business types 1–5 exist including Harbor", () => {
    for (const id of ONBOARDING_BUSINESS_TYPE_IDS) {
      expect(schema).toMatch(new RegExp(`\\(${id}, '`));
    }
    expect(schema).toContain("'Harbor'");
  });

  it("amenity_types 1–10 exist", () => {
    for (const id of ONBOARDING_AMENITY_IDS) {
      expect(schema).toMatch(new RegExp(`\\(${id}, '`));
    }
  });

  it("seabed_types 1–8 exist", () => {
    for (const id of ONBOARDING_SEABED_TYPE_IDS) {
      expect(schema).toMatch(
        new RegExp(`\\(${id}, '(Sand|Mud|Clay|Rock|Coral|Gravel|Weed|Mixed)'`),
      );
    }
  });
});

describe("BecomeHost ↔ API ↔ swagger wiring", () => {
  const page = readFileSync(
    join(process.cwd(), "client/pages/BecomeHost.tsx"),
    "utf8",
  );
  const slice = readFileSync(
    join(process.cwd(), "client/store/slices/hostOnboardingSlice.ts"),
    "utf8",
  );
  const api = readFileSync(join(process.cwd(), "api/index.ts"), "utf8");
  const swagger = readFileSync(join(process.cwd(), "swagger.yaml"), "utf8");
  const routes = readFileSync(
    join(process.cwd(), "client/AppRoutes.tsx"),
    "utf8",
  );

  it("routes /become-a-member to BecomeHost", () => {
    expect(routes).toContain('path="/become-a-member"');
    expect(routes).toContain("BecomeHost");
  });

  it("UI posts via Redux thunk to /api/marina-registration", () => {
    expect(slice).toContain('"/api/marina-registration"');
    expect(slice).toContain("rejectWithValue");
    expect(page).toContain("buildMarinaRegistrationPayload");
    expect(page).toContain("marinaRegistrationPayloadIssues");
    expect(page).toContain("uploadCdnImages");
  });

  it("API handler is registered and creates inactive marina + host", () => {
    expect(api).toContain('"/api/marina-registration"');
    expect(api).toContain("handleMarinaRegistration");
    expect(api).toContain("is_active, is_featured)");
    expect(api).toMatch(/VALUES \(\?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?, 0, 0\)/);
    expect(api).toContain("INSERT IGNORE INTO marina_hosts");
    expect(api).toContain("sendMarinaRegistrationEmails");
  });

  it("API rejects invalid lat/lng and filters amenity/seabed ids", () => {
    expect(api).toContain("Invalid latitude or longitude");
    expect(api).toContain("safeAmenityIds");
    expect(api).toContain("safeSeabedTypeId");
  });

  it("API allows latitude/longitude 0 (not falsy-gated)", () => {
    // Must not use bare `!latitude` which rejects 0
    const handler = api.slice(
      api.indexOf("const handleMarinaRegistration"),
      api.indexOf("const handleMarinaSearch"),
    );
    expect(handler).not.toMatch(/!latitude\s*\|\|/);
    expect(handler).not.toMatch(/!longitude\s*\)/);
  });

  it("swagger documents public POST /marina-registration", () => {
    expect(swagger).toContain("/marina-registration:");
    expect(swagger).toContain("submitMarinaRegistration");
    expect(swagger).toContain("business_type_id");
    expect(swagger).toMatch(/5=Harbor/);
  });

  it("wizard has 10 steps including Seabed, Gallery, Harbor type", () => {
    expect(page).toContain('title: "Seabed"');
    expect(page).toContain('title: "Gallery"');
    expect(page).toContain('title: "Review"');
    expect(page).toContain('label: "Harbor"');
    expect(slice).toContain("totalSteps: 10");
  });

  it("save-and-resume draft + admin activation are wired", () => {
    expect(page).toContain("saveHostOnboardingDraft");
    expect(page).toContain("hydrateOnboardingDraft");
    expect(slice).toContain("clearHostOnboardingDraft");
    expect(api).toContain("ONBOARDING_REVIEW_HOST_ID");
    expect(api).toContain("handleHostMarinaActivation");
    expect(api).toContain(
      '"/api/host/marina-management/:marinaId/activation"',
    );
    expect(swagger).toContain("/host/marina-management/{marinaId}/activation:");
    const marinasPage = readFileSync(
      join(process.cwd(), "client/pages/admin/Marinas.tsx"),
      "utf8",
    );
    const adminSlice = readFileSync(
      join(process.cwd(), "client/store/slices/adminMarinasSlice.ts"),
      "utf8",
    );
    expect(adminSlice).toContain("setMarinaActivation");
    expect(marinasPage).toContain("setMarinaActivation");
    expect(marinasPage).toContain("admin.marinas.activate");
  });
});
