import { describe, it, expect } from "vitest";
import {
  cn,
  formatLocalDate,
  parseLocalDate,
  parseSelectOptions,
  toApiErrorMessage,
  toDateKey,
  toLocalDateString,
} from "./utils";

describe("cn function", () => {
  it("should merge classes correctly", () => {
    expect(cn("text-red-500", "bg-blue-500")).toBe("text-red-500 bg-blue-500");
  });

  it("should handle conditional classes", () => {
    const isActive = true;
    expect(cn("base-class", isActive && "active-class")).toBe(
      "base-class active-class",
    );
  });

  it("should handle false and null conditions", () => {
    const isActive = false;
    expect(cn("base-class", isActive && "active-class", null)).toBe(
      "base-class",
    );
  });

  it("should merge tailwind classes properly", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("should work with object notation", () => {
    expect(cn("base", { conditional: true, "not-included": false })).toBe(
      "base conditional",
    );
  });
});

describe("toLocalDateString / toDateKey / parseLocalDate", () => {
  it("formats a local calendar Date as YYYY-MM-DD without UTC shift", () => {
    const date = new Date(2026, 7, 18, 23, 30, 0);
    expect(toLocalDateString(date)).toBe("2026-08-18");
  });

  it("extracts the calendar prefix from ISO timestamps", () => {
    expect(toDateKey("2026-08-18T00:00:00.000Z")).toBe("2026-08-18");
    expect(toDateKey("2026-08-18")).toBe("2026-08-18");
  });

  it("returns empty string for nullish values", () => {
    expect(toDateKey(null)).toBe("");
    expect(toDateKey(undefined)).toBe("");
    expect(toDateKey("")).toBe("");
  });

  it("parses YYYY-MM-DD as a local calendar day", () => {
    const date = parseLocalDate("2026-08-18");
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(7);
    expect(date.getDate()).toBe(18);
  });

  it("does not roll YYYY-MM-DD into the previous day", () => {
    const date = parseLocalDate("2026-01-01");
    expect(toLocalDateString(date)).toBe("2026-01-01");
  });

  it("returns an em dash for missing formatLocalDate input", () => {
    expect(formatLocalDate(null)).toBe("—");
    expect(formatLocalDate("not-a-date")).toBe("—");
  });
});

describe("parseSelectOptions", () => {
  it("passes through string arrays", () => {
    expect(
      parseSelectOptions([
        "Mexican-flagged (nacional)",
        "Foreign-flagged (extranjera)",
      ]),
    ).toEqual([
      "Mexican-flagged (nacional)",
      "Foreign-flagged (extranjera)",
    ]);
  });

  it("parses JSON strings from mysql TEXT columns", () => {
    expect(
      parseSelectOptions(
        '["Mexican-flagged (nacional)","Foreign-flagged (extranjera)"]',
      ),
    ).toEqual([
      "Mexican-flagged (nacional)",
      "Foreign-flagged (extranjera)",
    ]);
  });

  it("drops blank and non-string entries", () => {
    expect(parseSelectOptions(["ok", "", 12, null])).toEqual(["ok"]);
  });

  it("returns [] for null, objects, and invalid JSON", () => {
    expect(parseSelectOptions(null)).toEqual([]);
    expect(parseSelectOptions(undefined)).toEqual([]);
    expect(parseSelectOptions({ a: 1 })).toEqual([]);
    expect(parseSelectOptions("not-json")).toEqual([]);
  });
});

describe("toApiErrorMessage", () => {
  it("reads a string error field", () => {
    expect(
      toApiErrorMessage(
        { response: { data: { error: "Host not found" } } },
        "fallback",
      ),
    ).toBe("Host not found");
  });

  it("reads Vercel nested { error: { code, message } } without crashing React", () => {
    expect(
      toApiErrorMessage(
        {
          response: {
            data: {
              error: { code: "500", message: "A server error has occurred" },
            },
          },
        },
        "fallback",
      ),
    ).toBe("A server error has occurred");
  });

  it("returns the fallback when nothing usable is present", () => {
    expect(toApiErrorMessage({ response: { data: {} } }, "Try again")).toBe(
      "Try again",
    );
  });
});
