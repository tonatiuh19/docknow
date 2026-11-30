import { describe, expect, it } from "vitest";
import { parseAddress } from "./enrich-marina-locations";

describe("parseAddress (directory location fill)", () => {
  it("US: City, ST ZIP", () => {
    expect(parseAddress("Marina Office, 152 U.S. Hwy 158 W, Camden, NC 27921")).toEqual({
      city: "Camden",
      state: "NC",
      postal: "27921",
      country: "United States",
    });
  });

  it("US: state spelled out, no city", () => {
    expect(parseAddress("Tennessee 37620")).toEqual({ city: null, state: "TN", postal: "37620", country: "United States" });
  });

  it("Canada: province + postal code + country", () => {
    expect(parseAddress("625 Lakeview Dr, Kenora, ON P9N 4C7, Canada")).toEqual({
      city: "Kenora",
      state: "ON",
      postal: "P9N 4C7",
      country: "Canada",
    });
    expect(parseAddress("10 Chem. Hauser, Stanstead, QC J0B 1T0, Canada")).toMatchObject({ city: "Stanstead", state: "QC" });
  });

  it("non-US/CA country at the end (Grenada)", () => {
    expect(parseAddress("Lagoon Rd, St George's, Grenada")).toEqual({ city: "St George's", state: null, postal: null, country: "Grenada" });
  });

  it("only accepts real country names (not streets or US states)", () => {
    expect(parseAddress("Saltaire Marina, 120 Bay Walk, Atlantic Ave").country).toBeNull();
    expect(parseAddress("Boulder Point, Lake Powell, Utah").country).toBeNull();
    expect(parseAddress("East Bay St, Nassau, The Bahamas")).toMatchObject({ country: "Bahamas", city: "Nassau" });
    expect(parseAddress("Lance Aux Epines, ST. GEORGE'S, Grenada")).toMatchObject({ country: "Grenada", city: "St. George's" });
  });

  it("never takes a street line as the city", () => {
    expect(parseAddress("1200 Harbor Dr, FL 33139").city).toBeNull();
  });
});
