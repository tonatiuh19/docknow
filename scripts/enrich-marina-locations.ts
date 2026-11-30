/**
 * Fill missing city / state / postal code / country on imported directory marinas so Discover filters work.
 *
 *   npx tsx scripts/enrich-marina-locations.ts            dry run: writes a review CSV, changes nothing
 *   npx tsx scripts/enrich-marina-locations.ts --apply    writes the changes (claimed marinas are never touched)
 *
 * 1. Parse the stored address ("…, Kenora, ON P9N 4C7, Canada", "…, Camden, NC 27921", "…, St George's, Grenada").
 * 2. Rows still missing a city/state: reverse-geocode the coordinates with OpenStreetMap Nominatim
 *    (free; ≤1 request/second per its usage policy; generic User-Agent; only coordinates are sent).
 * Every proposed change is written to enrich-marina-locations-<timestamp>.csv in the current folder.
 */
import "dotenv/config";
import fs from "fs";
import mysql from "mysql2/promise";

const US_STATES: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA", colorado: "CO", connecticut: "CT",
  delaware: "DE", "district of columbia": "DC", florida: "FL", georgia: "GA", hawaii: "HI", idaho: "ID", illinois: "IL",
  indiana: "IN", iowa: "IA", kansas: "KS", kentucky: "KY", louisiana: "LA", maine: "ME", maryland: "MD",
  massachusetts: "MA", michigan: "MI", minnesota: "MN", mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE",
  nevada: "NV", "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY", "north carolina": "NC",
  "north dakota": "ND", ohio: "OH", oklahoma: "OK", oregon: "OR", pennsylvania: "PA", "rhode island": "RI",
  "south carolina": "SC", "south dakota": "SD", tennessee: "TN", texas: "TX", utah: "UT", vermont: "VT", virginia: "VA",
  washington: "WA", "west virginia": "WV", wisconsin: "WI", wyoming: "WY", "puerto rico": "PR",
};
const CA_PROVINCES = ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"];
const US_CODES = new Set(Object.values(US_STATES));

/** English country names (ISO 3166 regions) → canonical name, e.g. "grenada" → "Grenada". */
const COUNTRY_NAMES: Map<string, string> = (() => {
  const names = new Map<string, string>();
  const dn = new Intl.DisplayNames(["en"], { type: "region" });
  for (let a = 65; a <= 90; a++)
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      try {
        const name = dn.of(code);
        if (name && name !== code) names.set(name.toLowerCase(), name);
      } catch {
        /* not a region */
      }
    }
  names.set("the bahamas", "Bahamas");
  return names;
})();

/** "ST. GEORGE'S" → "St. George's"; mixed-case input is kept as is. */
export function tidyPlace(v: string): string {
  if (v !== v.toUpperCase() || !/[A-Z]/.test(v)) return v;
  return v.toLowerCase().replace(/(^|[\s\-./(])([a-zà-ÿ])/g, (_m, p, c) => p + c.toUpperCase()).replace(/'S\b/g, "'s");
}

export type Place = { city: string | null; state: string | null; postal: string | null; country: string | null };

/** Parse the tail of a Google-style address. Returns only what it is sure about. */
export function parseAddress(address: string): Place {
  const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
  const out: Place = { city: null, state: null, postal: null, country: null };
  if (!parts.length) return out;
  let tail = [...parts];
  const last = tail[tail.length - 1];
  if (/^(usa|united states|canada|mexico|méxico)$/i.test(last)) {
    out.country = /canada/i.test(last) ? "Canada" : /m[eé]xico/i.test(last) ? "Mexico" : "United States";
    tail = tail.slice(0, -1);
  } else if (tail.length >= 2 && COUNTRY_NAMES.has(last.toLowerCase())) {
    // A real country name at the end, e.g. "…, St George's, Grenada" (never a street or a US state).
    out.country = COUNTRY_NAMES.get(last.toLowerCase())!;
    const prev = tail[tail.length - 2];
    out.city = /^\d/.test(prev) ? null : tidyPlace(prev);
    return out;
  }
  // "ST 12345" / "ST 12345-6789" / "ON P9N 4C7" / "Tennessee 37620"
  const stateZip = tail[tail.length - 1] || "";
  const m =
    /^([A-Z]{2})\s+(\d{5}(?:-\d{4})?|[A-Z]\d[A-Z]\s?\d[A-Z]\d)$/.exec(stateZip) ||
    /^([A-Z]{2})$/.exec(stateZip) ||
    /^([A-Za-z .]+?)\s+(\d{5}(?:-\d{4})?)$/.exec(stateZip);
  if (m) {
    const st = m[1].length === 2 ? m[1].toUpperCase() : US_STATES[m[1].trim().toLowerCase()] || null;
    if (st && (US_CODES.has(st) || CA_PROVINCES.includes(st))) {
      out.state = st;
      out.postal = m[2] ? m[2].replace(/^([A-Z]\d[A-Z])(\d[A-Z]\d)$/, "$1 $2") : null;
      out.country = out.country || (CA_PROVINCES.includes(st) ? "Canada" : "United States");
      // The city is the part before "ST ZIP", unless that part is a street line (starts with a number / has a street word).
      const cand = tail.length >= 2 ? tail[tail.length - 2] : null;
      if (cand && !/^\d/.test(cand) && !/\b(rd|road|st|street|ave|avenue|hwy|highway|dr|drive|ln|lane|blvd|way|pkwy|route|rte)\b\.?$/i.test(cand)) {
        out.city = tidyPlace(cand);
      }
    }
  }
  return out;
}

type Geo = { city: string | null; state: string | null; postal: string | null; country: string | null };

/** OSM Nominatim reverse geocode (≤1 req/s). Returns 2-letter US/CA state codes when available. */
async function reverseGeocode(lat: number, lng: number): Promise<Geo | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`;
  const r = await fetch(url, { headers: { "User-Agent": "DockNowMarinaDirectory/1.0 (directory data cleanup)" }, signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Nominatim ${r.status}`);
  const j: any = await r.json();
  const a = j?.address || {};
  const iso = String(a["ISO3166-2-lvl4"] || "");
  const code = /^(US|CA)-([A-Z]{2})$/.exec(iso)?.[2] || null;
  return {
    city: a.city || a.town || a.village || a.hamlet || a.municipality || a.county || null,
    state: code || a.state || null,
    postal: a.postcode || null,
    country: a.country || null,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

async function main() {
  const apply = process.argv.includes("--apply");
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "false" ? undefined : { minVersion: "TLSv1.2" },
  });
  try {
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT id, name, address, city, state, postal_code, country, latitude, longitude FROM marinas
       WHERE listing_source = 'directory_import' AND claim_status = 'unclaimed'
         AND (TRIM(IFNULL(city,'')) = '' OR TRIM(IFNULL(state,'')) = '' OR TRIM(IFNULL(postal_code,'')) = ''
              OR (country = 'United States' AND address NOT REGEXP '[A-Z]{2} [0-9]{5}' AND (latitude < 24.3 OR longitude > -66.8)))`,
    );
    console.log(`🔎 ${rows.length} listings with gaps`);
    const changes: { id: number; name: string; field: string; from: string; to: string; source: string }[] = [];
    let geocoded = 0;
    for (const r of rows) {
      const cur = { city: String(r.city || "").trim(), state: String(r.state || "").trim(), postal: String(r.postal_code || "").trim(), country: String(r.country || "").trim() };
      const parsed = parseAddress(String(r.address || ""));
      const next = { ...cur };
      const take = (field: keyof typeof next, value: string | null, source: string, overwrite = false) => {
        if (!value || (next[field] && !overwrite)) return;
        if (value === next[field]) return;
        changes.push({ id: Number(r.id), name: r.name, field, from: next[field], to: value, source });
        next[field] = value;
      };
      // Country from the address always wins (fixes defaulted "United States", e.g. Grenada).
      if (parsed.country && parsed.country !== cur.country) take("country", parsed.country, "address", true);
      take("city", parsed.city, "address");
      take("state", parsed.state, "address");
      take("postal", parsed.postal, "address");
      if (!next.city || (!next.state && /united states|canada/i.test(next.country))) {
        try {
          await sleep(1100);
          const g = await reverseGeocode(Number(r.latitude), Number(r.longitude));
          geocoded++;
          if (g) {
            take("city", g.city ? tidyPlace(g.city) : null, "geocode");
            take("state", g.state, "geocode");
            take("postal", g.postal && /^(\d{5}|[A-Z]\d[A-Z] ?\d[A-Z]\d)$/i.test(g.postal) ? g.postal.toUpperCase() : null, "geocode");
            if (!next.country && g.country) take("country", g.country, "geocode");
          }
        } catch (e) {
          console.warn(`⚠️  geocode failed for #${r.id}: ${e instanceof Error ? e.message : e}`);
        }
        process.stdout.write(`\r🌍 geocoded ${geocoded}`);
      }
      if (apply && (next.city !== cur.city || next.state !== cur.state || next.postal !== cur.postal || next.country !== cur.country)) {
        await conn.query(
          `UPDATE marinas SET city = ?, state = ?, postal_code = ?, country = ? WHERE id = ? AND claim_status = 'unclaimed'`,
          [next.city || "", next.state || null, next.postal || null, next.country || "United States", r.id],
        );
      }
    }
    const file = `enrich-marina-locations-${new Date().toISOString().replace(/[:.]/g, "-")}.csv`;
    fs.writeFileSync(file, ["id,name,field,from,to,source", ...changes.map((c) => [c.id, c.name, c.field, c.from, c.to, c.source].map(csvCell).join(","))].join("\n"));
    const by = (s: string) => changes.filter((c) => c.source === s).length;
    console.log(`\n✍️  ${changes.length} field changes (${by("address")} from address, ${by("geocode")} from geocoding) → ${file}`);
    console.log(apply ? "✅ Applied." : "ℹ️  Dry run. Re-run with --apply to write.");
  } finally {
    await conn.end();
  }
}

if (process.argv[1]?.endsWith("enrich-marina-locations.ts")) {
  main().catch((e) => {
    console.error(`❌ ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
