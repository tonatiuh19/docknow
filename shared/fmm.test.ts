import { describe, it, expect } from "vitest";
import {
  parseFmmDocumentText,
  mergeOcrIntoCrewMember,
  isCrewMemberComplete,
} from "./fmmOcr";
import {
  buildManifestFilename,
  generateInmManifestBuffer,
} from "./fmmManifest";
import { buildFmmPdfFilename, generateFmmPdfPacket, isFmmPdfSessionReady, pdfSafeText } from "./fmmPdf";
import {
  isMexicoMarina,
  resolveInmPortForMarina,
  crewDisplayName,
} from "./fmm";
import { isFmmArrivalPacketReady, isFmmConciergeStep } from "./fmmHelpers";
import type { FmmConciergeSession, FmmCrewMember } from "./fmm";

const SAMPLE_MRZ = [
  "P<USADOE<<JOHN<WILLIAM<<<<<<<<<<<<<<<<<<<<<<",
  "A123456789USA8001011M2501012<<<<<<<<<<<<<<04",
].join("\n");

const BLANK_FMM_SNIPPET = [
  "FORMA MIGRATORIA MÚLTIPLE (FMM)",
  "REGISTRO DE ENTRADA/ENTRY REGISTRATION",
  "Marítima/Maritime",
  "1. Nombre(s) / First (& middle) name(s)",
  "2. Apellido (s) / Surname",
].join("\n");

const FILLED_FMM_SNIPPET = [
  "FORMA MIGRATORIA MÚLTIPLE (FMM)",
  "Nombre(s) / First name: John",
  "Apellido(s) / Surname: Doe",
  "Nacionalidad / Nationality: United States",
  "Passport No.: A12345678",
  "Fecha de Nacimiento / Date of birth: 01/15/1980",
  "Masculino/Male",
  "Marítima/Maritime",
  "embarcación / Airline or vessel name: Sea Breeze",
  "matrícula / Flight or vessel registration: MX-1234",
].join("\n");

describe("parseFmmDocumentText", () => {
  it("returns low confidence for empty text", () => {
    const result = parseFmmDocumentText("");
    expect(result.crew).toHaveLength(0);
    expect(result.confidence).toBe("low");
    expect(result.notes[0]).toMatch(/No readable text/i);
  });

  it("detects blank FMM template with no extractable data", () => {
    const result = parseFmmDocumentText(BLANK_FMM_SNIPPET);
    expect(result.crew).toHaveLength(0);
    expect(result.notes.some((n) => /blank FMM template/i.test(n))).toBe(true);
  });

  it("extracts fields from filled FMM-like text", () => {
    const result = parseFmmDocumentText(FILLED_FMM_SNIPPET);
    expect(result.crew).toHaveLength(1);
    expect(result.crew[0].first_name).toMatch(/John/i);
    expect(result.crew[0].last_name).toMatch(/Doe/i);
    expect(result.crew[0].passport_number).toBe("A12345678");
    expect(result.crew[0].date_of_birth).toBe("1980-01-15");
    expect(result.crew[0].sex).toBe("male");
    expect(result.vessel_name).toMatch(/Sea Breeze/i);
    expect(result.vessel_registration).toBe("MX-1234");
    expect(result.entry_mode).toBe("maritime");
  });

  it("parses passport MRZ when present", () => {
    const result = parseFmmDocumentText(SAMPLE_MRZ);
    expect(result.crew[0].first_name).toBe("JOHN WILLIAM");
    expect(result.crew[0].last_name).toBe("DOE");
    expect(result.crew[0].passport_number).toBe("A12345678");
    expect(result.crew[0].nationality).toBe("USA");
    expect(result.confidence).toBe("high");
  });

  it("accepts passport number only with low confidence", () => {
    const result = parseFmmDocumentText("Passport No.: X98765432");
    expect(result.crew).toHaveLength(1);
    expect(result.crew[0].passport_number).toBe("X98765432");
    expect(result.confidence).toBe("low");
  });

  it("ignores whitespace-only input", () => {
    const result = parseFmmDocumentText("   \n\t  ");
    expect(result.crew).toHaveLength(0);
    expect(result.confidence).toBe("low");
  });

  it("does not treat nationality label as crew name", () => {
    const result = parseFmmDocumentText(
      "Nacionalidad / Nationality\nPassport No.: Z11111111",
    );
    expect(result.crew[0].first_name).toBeUndefined();
    expect(result.crew[0].passport_number).toBe("Z11111111");
  });
});

describe("isCrewMemberComplete", () => {
  const complete: FmmCrewMember = {
    first_name: "John",
    last_name: "Doe",
    full_name: "John Doe",
    nationality: "US",
    country_of_residence: "US",
    passport_number: "A12345678",
    date_of_birth: "1980-01-15",
    sex: "male",
    role: "captain",
  };

  it("accepts a fully populated crew member", () => {
    expect(isCrewMemberComplete(complete)).toBe(true);
  });

  it("rejects missing sex", () => {
    expect(isCrewMemberComplete({ ...complete, sex: null })).toBe(false);
  });

  it("rejects missing country of residence", () => {
    expect(isCrewMemberComplete({ ...complete, country_of_residence: "" })).toBe(
      false,
    );
  });

  it("rejects missing immigration card number when flag is set", () => {
    expect(
      isCrewMemberComplete({
        ...complete,
        has_mexican_immigration_document: true,
        immigration_form_number: "",
      }),
    ).toBe(false);
    expect(
      isCrewMemberComplete({
        ...complete,
        has_mexican_immigration_document: true,
        immigration_form_number: "FM2-123",
      }),
    ).toBe(true);
  });
});

describe("mergeOcrIntoCrewMember", () => {
  it("does not overwrite existing values", () => {
    const existing: FmmCrewMember = {
      first_name: "Jane",
      last_name: "Smith",
      full_name: "Jane Smith",
      nationality: "CA",
      country_of_residence: "CA",
      passport_number: "X999",
      date_of_birth: "1990-05-05",
      sex: "female",
      role: "crew",
    };
    const merged = mergeOcrIntoCrewMember(existing, {
      first_name: "John",
      passport_number: "A111",
    });
    expect(merged.first_name).toBe("Jane");
    expect(merged.passport_number).toBe("X999");
  });
});

describe("generateInmManifestBuffer", () => {
  const crew: FmmCrewMember[] = [
    {
      first_name: "John",
      last_name: "Doe",
      full_name: "John Doe",
      nationality: "US",
      country_of_residence: "US",
      passport_number: "A12345678",
      date_of_birth: "1980-01-15",
      sex: "male",
      role: "captain",
    },
  ];

  it("builds a non-empty XLS buffer", () => {
    const buffer = generateInmManifestBuffer({
      vesselName: "Sea Breeze",
      vesselRegistration: "MX-1",
      arrivalDate: "2026-08-01",
      portCode: "CABO",
      crew,
    });
    expect(buffer.length).toBeGreaterThan(100);
    // Legacy .xls uses OLE compound document header (not ZIP)
    expect(buffer[0]).toBe(0xd0);
  });

  it("builds deterministic manifest filename", () => {
    const name = buildManifestFilename({
      vesselName: "Sea Breeze",
      vesselRegistration: "MX-1",
      arrivalDate: "2026-08-01",
      portCode: "CABO",
      crew,
    });
    expect(name).toBe("PTO_ARV_20260801_SEA_BREEZE.xls");
  });

  it("handles empty crew list", () => {
    const buffer = generateInmManifestBuffer({
      vesselName: "Sea Breeze",
      vesselRegistration: "MX-1",
      arrivalDate: "2026-08-01",
      portCode: "CABO",
      crew: [],
    });
    expect(buffer.length).toBeGreaterThan(50);
  });
});

describe("generateFmmPdfPacket", () => {
  it("creates one PDF page per crew member", async () => {
    const crew: FmmCrewMember[] = [
      {
        first_name: "John",
        last_name: "Doe",
        full_name: "John Doe",
        nationality: "US",
        country_of_residence: "US",
        passport_number: "A12345678",
        date_of_birth: "1980-01-15",
        sex: "male",
        role: "captain",
      },
      {
        first_name: "Jane",
        last_name: "Doe",
        full_name: "Jane Doe",
        nationality: "US",
        country_of_residence: "US",
        passport_number: "B87654321",
        date_of_birth: "1982-03-20",
        sex: "female",
        role: "crew",
      },
    ];
    const pdf = await generateFmmPdfPacket(
      {
        vessel_name: "Sea Breeze",
        vessel_registration: "MX-1",
        arrival_date: "2026-08-01",
        port_name: "Cabo San Lucas",
        destination_city: "Cabo San Lucas",
        destination_state: "BCS",
        stay_address: "IGY Marina",
        travel_purpose: "tripulacion",
        entry_mode: "maritime",
      },
      crew,
    );
    expect(pdf.slice(0, 4).toString()).toBe("%PDF");
    expect(buildFmmPdfFilename("Sea Breeze", crew.length)).toBe(
      "FMM_OFICIAL_SEA_BREEZE_2CREW.pdf",
    );
  });

  it("embeds extractable overlay values for all official fields", async () => {
    const { PDFParse } = await import("pdf-parse");
    const pdf = await generateFmmPdfPacket(
      {
        vessel_name: "SEA BREEZE",
        vessel_registration: "MX-1234",
        arrival_date: "2026-08-01",
        port_name: "Cabo San Lucas",
        destination_city: "Cabo San Lucas",
        destination_state: "BCS",
        stay_address: "IGY Marina Cabo",
        travel_purpose: "turismo",
        entry_mode: "maritime",
      },
      [
        {
          first_name: "MARIA",
          last_name: "GARCIA",
          full_name: "MARIA GARCIA",
          nationality: "USA",
          country_of_residence: "USA",
          passport_number: "P98765432",
          date_of_birth: "1990-12-05",
          sex: "female",
          role: "passenger",
          has_mexican_immigration_document: true,
          immigration_form_number: "FM2-998877",
        },
      ],
    );
    const parser = new PDFParse({ data: new Uint8Array(pdf) });
    const parsed = await parser.getText();
    await parser.destroy();
    const text = parsed.text || "";
    for (const token of [
      "MARIA",
      "GARCIA",
      "USA",
      "P98765432",
      "FM2-998877",
      "SEA BREEZE",
      "MX-1234",
      "CABO SAN LUCAS",
      "IGY MARINA CABO",
      "05",
      "12",
      "1990",
      "01",
      "08",
      "2026",
    ]) {
      expect(text).toContain(token);
    }
  });

  it("creates empty-crew placeholder page without throwing", async () => {
    const pdf = await generateFmmPdfPacket(
      {
        vessel_name: "NONE",
        arrival_date: "2026-01-01",
        port_name: "Cabo",
      },
      [],
    );
    expect(pdf.slice(0, 4).toString()).toBe("%PDF");
  });
});

describe("isFmmPdfSessionReady", () => {
  const baseSession = {
    vessel_name: "Sea Breeze",
    vessel_registration: "MX-1",
    arrival_date: "2026-08-01",
    port_name: "Cabo",
    destination_city: "Cabo",
    destination_state: "BCS",
    stay_address: "Marina",
    travel_purpose: "tripulacion" as const,
  };
  const crew: FmmCrewMember[] = [
    {
      first_name: "John",
      last_name: "Doe",
      full_name: "John Doe",
      nationality: "US",
      passport_number: "A1",
      role: "captain",
    },
  ];

  it("accepts complete session", () => {
    expect(isFmmPdfSessionReady(baseSession, crew).ok).toBe(true);
  });

  it("rejects missing travel purpose", () => {
    const result = isFmmPdfSessionReady(
      { ...baseSession, travel_purpose: null },
      crew,
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join(" ")).toMatch(/travel_purpose/i);
  });

  it("rejects missing vessel registration", () => {
    const result = isFmmPdfSessionReady(
      { ...baseSession, vessel_registration: "" },
      crew,
    );
    expect(result.ok).toBe(false);
  });
});

describe("normalizeFmmDate", () => {
  it("keeps ISO date prefix", async () => {
    const { normalizeFmmDate } = await import("./fmmPdf");
    expect(normalizeFmmDate("2026-07-23T06:00:00.000Z")).toBe("2026-07-23");
    expect(normalizeFmmDate("2026-07-23")).toBe("2026-07-23");
  });

  it("parses Date objects", async () => {
    const { normalizeFmmDate } = await import("./fmmPdf");
    expect(normalizeFmmDate(new Date("2026-07-23T12:00:00.000Z"))).toBe(
      "2026-07-23",
    );
  });
});

describe("pdfSafeText", () => {
  it("uppercases and keeps spanish accents", () => {
    expect(pdfSafeText("José Muñoz")).toBe("JOSÉ MUÑOZ");
  });

  it("clips long values", () => {
    expect(pdfSafeText("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 10).length).toBe(10);
  });
});

describe("isMexicoMarina", () => {
  it("matches common country strings", () => {
    expect(isMexicoMarina("Mexico")).toBe(true);
    expect(isMexicoMarina("méxico")).toBe(true);
    expect(isMexicoMarina("MX")).toBe(true);
    expect(isMexicoMarina("United States")).toBe(false);
    expect(isMexicoMarina(null)).toBe(false);
  });
});

describe("resolveInmPortForMarina", () => {
  it("resolves Cabo by city", () => {
    const port = resolveInmPortForMarina({ city: "Cabo San Lucas" });
    expect(port.port_code).toBe("CABO");
  });

  it("falls back to Ensenada for unknown city", () => {
    const port = resolveInmPortForMarina({ city: "Unknown" });
    expect(port.port_code).toBe("ENSENADA");
  });
});

describe("isFmmConciergeStep", () => {
  it("detects by external_validation mode", () => {
    expect(
      isFmmConciergeStep(
        { external_validation: { mode: "fmm_concierge" }, title: "Docs" },
        "United States",
      ),
    ).toBe(true);
  });

  it("detects Mexico marina by title fallback", () => {
    expect(
      isFmmConciergeStep(
        { title: "Mexico FMM Concierge" },
        "Mexico",
      ),
    ).toBe(true);
  });
});

describe("crewDisplayName", () => {
  it("prefers first and last name", () => {
    expect(
      crewDisplayName({
        first_name: "John",
        last_name: "Doe",
        full_name: "",
        nationality: "US",
        passport_number: "A1",
        role: "captain",
      }),
    ).toBe("John Doe");
  });
});

describe("isFmmArrivalPacketReady", () => {
  const completeCrew: FmmCrewMember = {
    first_name: "John",
    last_name: "Doe",
    full_name: "John Doe",
    nationality: "US",
    passport_number: "A12345678",
    date_of_birth: "1980-01-15",
    sex: "male",
    country_of_residence: "US",
    role: "captain",
  };

  it("returns true for fmm_ready status", () => {
    const session = {
      status: "fmm_ready",
      crew: [completeCrew],
    } as FmmConciergeSession;
    expect(isFmmArrivalPacketReady(session)).toBe(true);
  });

  it("returns false when draft and incomplete", () => {
    const session = {
      status: "draft",
      attestation_accepted_at: null,
      crew: [{ ...completeCrew, passport_number: "" }],
    } as FmmConciergeSession;
    expect(isFmmArrivalPacketReady(session)).toBe(false);
  });
});
