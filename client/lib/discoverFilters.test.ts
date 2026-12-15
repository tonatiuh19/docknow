import { describe, expect, it } from "vitest";
import {
  DEFAULT_DISCOVER_FILTERS,
  countActiveFilters,
  metersToUnit,
  parseDiscoverFilters,
  serializeDiscoverFilters,
  toIsoDay,
  toMarinaSearchParams,
  unitToMeters,
} from "@/lib/discoverFilters";

describe("discover filters ⇄ URL", () => {
  it("a clean Discover keeps a clean URL", () => {
    expect(serializeDiscoverFilters(DEFAULT_DISCOVER_FILTERS).toString()).toBe("");
    expect(parseDiscoverFilters(new URLSearchParams())).toEqual(DEFAULT_DISCOVER_FILTERS);
  });

  it("round-trips every filter", () => {
    const f = {
      ...DEFAULT_DISCOVER_FILTERS,
      country: "United States",
      state: "FL",
      city: "Miami",
      checkIn: "2027-01-10",
      checkOut: "2027-01-14",
      minPrice: 50,
      maxPrice: 400,
      boatLengthM: 12.19,
      draftM: 2.5,
      amenities: ["wifi", "fuel"],
      businessTypeId: "3",
      seabedTypes: [1, 2],
      marinaFeatures: ["has_fuel_dock"],
      protectionLevel: "good",
      bookableOnly: true,
      sort: "price_asc" as const,
    };
    expect(parseDiscoverFilters(serializeDiscoverFilters(f))).toEqual(f);
  });

  it("keeps legacy links working (home page searchTerm, minBoatLength in meters)", () => {
    const f = parseDiscoverFilters(new URLSearchParams("searchTerm=Mazatl%C3%A1n&checkIn=2027-02-01&minBoatLength=15"));
    expect(f).toMatchObject({ q: "Mazatlán", checkIn: "2027-02-01", boatLengthM: 15 });
  });

  it("drops invalid values instead of sending them to the API", () => {
    const f = parseDiscoverFilters(
      new URLSearchParams("checkIn=2027-02-05&checkOut=2027-02-01&sort=evil&seabedTypes=1,x,-3&minPrice=abc&businessTypeId=1;drop"),
    );
    expect(f).toMatchObject({ checkIn: "2027-02-05", checkOut: "", sort: "", seabedTypes: [1], minPrice: 0, businessTypeId: "" });
  });
});

describe("toMarinaSearchParams", () => {
  it("only checks availability once both dates are picked", () => {
    const one = toMarinaSearchParams({ ...DEFAULT_DISCOVER_FILTERS, checkIn: "2027-01-10" });
    expect(one.checkIn).toBeUndefined();
    const both = toMarinaSearchParams({ ...DEFAULT_DISCOVER_FILTERS, checkIn: "2027-01-10", checkOut: "2027-01-12" });
    expect(both).toMatchObject({ checkIn: "2027-01-10", checkOut: "2027-01-12" });
  });

  it("sends nothing for defaults", () => {
    const p = toMarinaSearchParams(DEFAULT_DISCOVER_FILTERS);
    expect(Object.entries(p).filter(([, v]) => v !== undefined)).toEqual([
      ["limit", 20],
      ["offset", 0],
    ]);
  });
});

describe("helpers", () => {
  it("counts active filters (a place counts once, sort is not a filter)", () => {
    expect(countActiveFilters(DEFAULT_DISCOVER_FILTERS)).toBe(0);
    expect(
      countActiveFilters({ ...DEFAULT_DISCOVER_FILTERS, country: "Mexico", city: "Cancún", amenities: ["wifi", "fuel"], sort: "name" }),
    ).toBe(3);
  });

  it("converts boat sizes between ft and m without drift", () => {
    expect(metersToUnit(unitToMeters(40, "ft"), "ft")).toBe(40);
    expect(metersToUnit(12.3, "m")).toBe(12.5);
  });

  it("formats local days without a time-zone shift", () => {
    expect(toIsoDay(new Date(2027, 0, 5, 23, 30))).toBe("2027-01-05");
  });
});
