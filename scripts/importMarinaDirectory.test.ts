import { describe, expect, it } from "vitest";
import { businessTypeFor, coordsFromMapsUrl, formatPhone, parseCsv, slugify, toListing } from "./import-marina-directory";

const HEADER =
  "business_name,city,state,country,address,full_address,postal_code,phone_number,phone_usable,website_url,google_maps_url,google_listing_id,business_id,rating,priority_prospect";
const MAPS = "https://www.google.com/maps/place/X/data=!4m7!3m6!1s0x1:0x2!8m2!3d36.3214089!4d-76.1767767!16s%2Fg";

describe("marina directory import", () => {
  it("parses quoted CSV fields with commas, quotes, newlines and a BOM", () => {
    const rows = parseCsv(`﻿a,b,c\n"x, y","say ""hi""","line1\nline2"\n`);
    expect(rows).toEqual([{ a: "x, y", b: 'say "hi"', c: "line1\nline2" }]);
  });

  it("reads coordinates from the Google Maps URL (CSV lat/lng are empty)", () => {
    expect(coordsFromMapsUrl(MAPS)).toEqual({ lat: 36.3214089, lng: -76.1767767 });
    expect(coordsFromMapsUrl("https://maps.google.com/?q=x")).toBeNull();
  });

  it("formats NANP phones and keeps others as +digits within 20 chars", () => {
    expect(formatPhone("2523381957", "United States")).toBe("+1 252-338-1957");
    expect(formatPhone("1 (604) 555-0100", "Canada")).toBe("+1 604-555-0100");
    expect(formatPhone("526691234567", "Mexico")).toBe("+526691234567");
    expect(formatPhone("", "United States")).toBeNull();
  });

  it("slugifies accents and apostrophes", () => {
    expect(slugify("Lamb's Marina")).toBe("lambs-marina");
    expect(slugify("Marina El Cid Mazatlán")).toBe("marina-el-cid-mazatlan");
  });

  it("maps names to business types", () => {
    expect(businessTypeFor("Bayview Yacht Club")).toBe(4);
    expect(businessTypeFor("Smith Dry Stack")).toBe(2);
    expect(businessTypeFor("Old Town Harbor")).toBe(5);
    expect(businessTypeFor("Harbor Marina")).toBe(1);
  });

  it("builds a directory listing and skips rows without coordinates", () => {
    const [row] = parseCsv(
      `${HEADER}\nLamb's Marina,Camden,NC,United States,152 Hwy,,27921,2523381957,1,https://www.lambsmarina.com/,${MAPS},0x1:0x2,uuid,4.5,1\n`,
    );
    const l = toListing(row);
    expect("skip" in l).toBe(false);
    if ("skip" in l) return;
    expect(l).toMatchObject({
      external_listing_id: "0x1:0x2",
      name: "Lamb's Marina",
      city: "Camden",
      contact_phone: "+1 252-338-1957",
      google_rating: 4.5,
      is_priority_prospect: 1,
      currency_code: "USD",
      latitude: 36.3214089,
    });
    expect(toListing({ ...row, google_maps_url: "https://x" })).toEqual({ skip: "no coordinates" });
    expect(toListing({ ...row, phone_usable: "0" })).toMatchObject({ contact_phone: null });
  });
});
