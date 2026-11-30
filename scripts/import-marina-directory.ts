/**
 * Import a Google Maps marina prospect CSV (scraper schema_version 2) as claimable DockNow directory listings.
 *
 *   npx tsx scripts/import-marina-directory.ts <file.csv>            dry run: report only
 *   npx tsx scripts/import-marina-directory.ts <file.csv> --apply    write to the database in .env
 *
 * Each row becomes (or updates) a `marinas` row with is_directory_only=1, listing_source='directory_import',
 * keyed by external_listing_id = google_listing_id. Re-imports update UNCLAIMED listings only: a claimed marina
 * is never touched. Coordinates come from the !3d/!4d part of google_maps_url (the CSV lat/lng columns are empty).
 */
import "dotenv/config";
import fs from "fs";
import mysql from "mysql2/promise";

type Row = Record<string, string>;

/** RFC 4180 CSV parser (quoted fields, embedded commas/newlines, "" escapes, BOM). */
export function parseCsv(text: string): Row[] {
  const src = text.replace(/^﻿/, "");
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      record.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else field += c;
  }
  if (field || record.length) {
    record.push(field);
    records.push(record);
  }
  const [header, ...rows] = records.filter((r) => r.some((v) => v.trim()));
  return rows.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

/** "2523381957" → "+1 252-338-1957" (NANP); other numbers kept as digits with a leading +. Max 20 chars. */
export function formatPhone(raw: string, country: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const nanp = /united states|canada/i.test(country) || !country;
  if (nanp && digits.length === 10) return `+1 ${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (nanp && digits.length === 11 && digits.startsWith("1")) return `+1 ${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  return `+${digits}`.slice(0, 20);
}

export function coordsFromMapsUrl(url: string): { lat: number; lng: number } | null {
  const m = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(url);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export function businessTypeFor(name: string): number {
  if (/yacht club/i.test(name)) return 4; // Yacht Club
  if (/\bdry stack|dry storage\b/i.test(name)) return 2; // Dry Storage Marina
  if (/\bharbou?r\b/i.test(name) && !/marina/i.test(name)) return 5; // Harbor
  return 1; // Full Service Marina
}

export type DirectoryListing = {
  external_listing_id: string;
  name: string;
  description: string;
  business_type_id: number;
  city: string;
  state: string | null;
  country: string;
  address: string | null;
  postal_code: string | null;
  latitude: number;
  longitude: number;
  contact_phone: string | null;
  website_url: string | null;
  google_maps_url: string;
  google_rating: number | null;
  is_priority_prospect: number;
  currency_code: string;
};

export function toListing(r: Row): DirectoryListing | { skip: string } {
  const id = r.google_listing_id || r.business_id;
  if (!id) return { skip: "no listing id" };
  const name = r.business_name?.replace(/\s+/g, " ").trim();
  if (!name) return { skip: "no name" };
  const coords = coordsFromMapsUrl(r.google_maps_url || "");
  if (!coords) return { skip: "no coordinates" };
  const country = r.country || "United States";
  const city = r.city || "";
  const where = [city, r.state].filter(Boolean).join(", ");
  const rating = Number(r.rating);
  return {
    external_listing_id: id.slice(0, 128),
    name: name.slice(0, 255),
    description: `${name} is a marina${where ? ` in ${where}` : ""}. This listing isn't bookable on DockNow yet. If you own or manage it, claim it to start receiving bookings.`,
    business_type_id: businessTypeFor(name),
    city: city.slice(0, 255),
    state: r.state ? r.state.slice(0, 255) : null,
    country: country.slice(0, 100),
    address: r.address || r.full_address || null,
    postal_code: r.postal_code ? r.postal_code.slice(0, 20) : null,
    latitude: Number(coords.lat.toFixed(8)),
    longitude: Number(coords.lng.toFixed(8)),
    contact_phone: r.phone_usable === "0" ? null : formatPhone(r.phone_number || "", country),
    website_url: /^https?:\/\//i.test(r.website_url || "") ? r.website_url : null,
    google_maps_url: r.google_maps_url,
    google_rating: Number.isFinite(rating) && rating > 0 && rating <= 5 ? Number(rating.toFixed(1)) : null,
    is_priority_prospect: r.priority_prospect === "1" ? 1 : 0,
    currency_code: /canada/i.test(country) ? "CAD" : /mexico/i.test(country) ? "MXN" : "USD",
  };
}

async function main() {
  const file = process.argv[2];
  const apply = process.argv.includes("--apply");
  if (!file || !fs.existsSync(file)) throw new Error("Usage: npx tsx scripts/import-marina-directory.ts <file.csv> [--apply]");
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  const listings: DirectoryListing[] = [];
  const skipped: Record<string, number> = {};
  const seen = new Set<string>();
  for (const r of rows) {
    const l = toListing(r);
    if ("skip" in l) {
      skipped[l.skip] = (skipped[l.skip] || 0) + 1;
      continue;
    }
    if (seen.has(l.external_listing_id)) {
      skipped["duplicate listing id"] = (skipped["duplicate listing id"] || 0) + 1;
      continue;
    }
    seen.add(l.external_listing_id);
    listings.push(l);
  }
  console.log(`📄 ${rows.length} rows → ${listings.length} listings; skipped: ${JSON.stringify(skipped)}`);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "false" ? undefined : { minVersion: "TLSv1.2" },
  });
  try {
    const [slugRows] = await conn.query<mysql.RowDataPacket[]>("SELECT slug, external_listing_id FROM marinas");
    const slugByListing = new Map(slugRows.filter((r) => r.external_listing_id).map((r) => [String(r.external_listing_id), String(r.slug)]));
    const taken = new Set(slugRows.map((r) => String(r.slug)));
    const [claimedRows] = await conn.query<mysql.RowDataPacket[]>(
      "SELECT external_listing_id FROM marinas WHERE external_listing_id IS NOT NULL AND claim_status = 'claimed'",
    );
    const claimed = new Set(claimedRows.map((r) => String(r.external_listing_id)));

    let inserts = 0;
    let updates = 0;
    const values: any[][] = [];
    for (const l of listings) {
      if (claimed.has(l.external_listing_id)) continue;
      let slug = slugByListing.get(l.external_listing_id);
      if (slug) updates++;
      else {
        inserts++;
        const base = slugify(l.name) || "marina";
        const withCity = slugify(`${l.name} ${l.city} ${l.state || ""}`) || base;
        slug = !taken.has(base) ? base : !taken.has(withCity) ? withCity : `${withCity}-${l.external_listing_id.replace(/[^a-z0-9]/gi, "").slice(-6).toLowerCase()}`;
        taken.add(slug);
      }
      values.push([
        l.name, slug, l.description, l.business_type_id, 0, l.city, l.state, l.country, l.address, l.postal_code,
        l.latitude, l.longitude, l.contact_phone, l.website_url, 1, 0, 1, l.currency_code,
        "directory_import", l.external_listing_id, l.google_maps_url, l.google_rating, l.is_priority_prospect,
      ]);
    }
    console.log(`🧭 ${inserts} new, ${updates} updates (unclaimed only), ${claimed.size} claimed listings left untouched.`);
    if (!apply) {
      console.log("ℹ️  Dry run. Re-run with --apply to write.");
      return;
    }
    const cols =
      "(name, slug, description, business_type_id, price_per_day, city, state, country, address, postal_code, latitude, longitude, contact_phone, website_url, is_active, is_featured, is_directory_only, currency_code, listing_source, external_listing_id, google_maps_url, google_rating, is_priority_prospect)";
    for (let i = 0; i < values.length; i += 400) {
      const batch = values.slice(i, i + 400);
      await conn.query(
        `INSERT INTO marinas ${cols} VALUES ?
         ON DUPLICATE KEY UPDATE
           name = IF(marinas.claim_status = 'unclaimed', VALUES(name), marinas.name),
           description = IF(marinas.claim_status = 'unclaimed', VALUES(description), marinas.description),
           city = IF(marinas.claim_status = 'unclaimed', VALUES(city), marinas.city),
           state = IF(marinas.claim_status = 'unclaimed', VALUES(state), marinas.state),
           country = IF(marinas.claim_status = 'unclaimed', VALUES(country), marinas.country),
           address = IF(marinas.claim_status = 'unclaimed', VALUES(address), marinas.address),
           postal_code = IF(marinas.claim_status = 'unclaimed', VALUES(postal_code), marinas.postal_code),
           latitude = IF(marinas.claim_status = 'unclaimed', VALUES(latitude), marinas.latitude),
           longitude = IF(marinas.claim_status = 'unclaimed', VALUES(longitude), marinas.longitude),
           contact_phone = IF(marinas.claim_status = 'unclaimed', VALUES(contact_phone), marinas.contact_phone),
           website_url = IF(marinas.claim_status = 'unclaimed', VALUES(website_url), marinas.website_url),
           google_maps_url = VALUES(google_maps_url),
           google_rating = VALUES(google_rating),
           is_priority_prospect = VALUES(is_priority_prospect)`,
        [batch],
      );
      process.stdout.write(`\r⬆️  ${Math.min(i + 400, values.length)}/${values.length}`);
    }
    console.log("\n✅ Import done.");
  } finally {
    await conn.end();
  }
}

if (process.argv[1]?.endsWith("import-marina-directory.ts")) {
  main().catch((e) => {
    console.error(`❌ ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
