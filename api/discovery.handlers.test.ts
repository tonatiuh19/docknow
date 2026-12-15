import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, fakeMysqlModule, startApi, type ApiClient } from "./testHarness";

vi.mock("mysql2/promise", () => fakeMysqlModule());
vi.mock("resend", () => ({ Resend: class { emails = { send: vi.fn(async () => ({ id: "test" })) }; } }));

let api: ApiClient;
beforeAll(async () => {
  api = await startApi();
}, 60_000);
afterAll(async () => api?.close());
beforeEach(() => db.reset());

describe("discovery: directory listings are opt-in (protects the shipped mobile app)", () => {
  it("search without includeDirectory only returns bookable marinas", async () => {
    const res = await api.request("GET", "/api/marinas/search?limit=5");
    expect(res.status).toBe(200);
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).toMatch(/m\.is_directory_only = 0/);
  });

  it("search with includeDirectory=true does not filter directory listings out", async () => {
    await api.request("GET", "/api/marinas/search?limit=5&includeDirectory=true");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).not.toMatch(/m\.is_directory_only = 0 AND|WHERE m\.is_active = TRUE AND m\.is_directory_only = 0/);
  });

  it("price filters only match bookable marinas even with includeDirectory", async () => {
    await api.request("GET", "/api/marinas/search?includeDirectory=true&maxPrice=300");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).toMatch(/m\.is_directory_only = 0/);
    expect(search?.sql).toMatch(/m\.price_per_day <= \?/);
  });

  it("filters: legacy locations skip blank cities and directory listings unless requested", async () => {
    db.on(/SELECT DISTINCT city, state, country FROM marinas/, [
      { city: "Mazatlán", state: "Sinaloa", country: "Mexico" },
    ]);
    const res = await api.request("GET", "/api/marinas/filters");
    expect(res.status).toBe(200);
    const loc = db.find(/SELECT DISTINCT city, state, country FROM marinas/)[0];
    expect(loc.sql).toMatch(/TRIM\(IFNULL\(city, ''\)\) <> ''/);
    expect(loc.sql).toMatch(/is_directory_only = 0/);
    expect(res.body.data.locations).toEqual([{ city: "Mazatlán", state: "Sinaloa", country: "Mexico", label: "Mazatlán, Sinaloa" }]);
    expect(Array.isArray(res.body.data.locationTree)).toBe(true);

    db.reset();
    await api.request("GET", "/api/marinas/filters?includeDirectory=true");
    expect(db.find(/SELECT DISTINCT city, state, country FROM marinas/)[0].sql).not.toMatch(/is_directory_only = 0/);
  });

  it("filters: price range only considers bookable marinas", async () => {
    await api.request("GET", "/api/marinas/filters?includeDirectory=true");
    expect(db.find(/MIN\(price_per_day\)/)[0].sql).toMatch(/is_directory_only = 0/);
  });

  it("locationTree groups country → state (with names) → city and counts bookable", async () => {
    db.on(/GROUP BY country, IFNULL/, [
      { country: "United States", state: "NC", city: "Camden", n: 2, bookable: 0 },
      { country: "United States", state: "NC", city: "Beaufort", n: 1, bookable: 1 },
      { country: "Grenada", state: "", city: "St. George's", n: 2, bookable: 0 },
    ]);
    const res = await api.request("GET", "/api/marinas/filters?includeDirectory=true");
    const tree = res.body.data.locationTree;
    const us = tree.find((c: any) => c.country === "United States");
    expect(us).toMatchObject({ count: 3, bookable: 1 });
    expect(us.states[0]).toMatchObject({ code: "NC", name: "North Carolina", count: 3 });
    expect(us.states[0].cities.map((c: any) => c.city)).toEqual(["Beaufort", "Camden"]);
    expect(tree.find((c: any) => c.country === "Grenada").states[0]).toMatchObject({ code: "", count: 2 });
  });

  it("search: no sort keeps the original recommended order (mobile app contract)", async () => {
    await api.request("GET", "/api/marinas/search?limit=5");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).toMatch(/m\.is_featured DESC,\s+avg_rating DESC,\s+m\.created_at DESC/);
    // Same order, plus a unique last key so LIMIT/OFFSET pages never overlap.
    expect(search?.sql).toMatch(/m\.created_at DESC,\s+m\.id DESC/);
  });

  it("search: sort=price_asc keeps bookable first then cheapest, with a stable tiebreak", async () => {
    await api.request("GET", "/api/marinas/search?includeDirectory=true&sort=price_asc");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).toMatch(/ORDER BY m\.is_directory_only ASC, m\.price_per_day ASC, m\.id ASC/);
  });

  it("search: unknown sort values fall back to the recommended order", async () => {
    await api.request("GET", "/api/marinas/search?sort=;DROP");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).not.toMatch(/DROP/);
    expect(search?.sql).toMatch(/m\.created_at DESC/);
  });

  it("search: bookableOnly hides directory listings even with includeDirectory", async () => {
    await api.request("GET", "/api/marinas/search?includeDirectory=true&bookableOnly=true");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql));
    expect(search?.sql).toMatch(/m\.is_directory_only = 0/);
  });

  it("search with dates: availability is driven from slips (fast) with check-out/check-in params in order", async () => {
    const res = await api.request("GET", "/api/marinas/search?checkIn=2027-03-10&checkOut=2027-03-14");
    expect(res.status).toBe(200);
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql))!;
    // Regression: a marinas-first correlated EXISTS took ~45 s on TiDB.
    expect(search.sql).toMatch(/SELECT DISTINCT s\.marina_id\s+FROM slips s/);
    expect(search.sql).not.toMatch(/SELECT DISTINCT m\.id as marina_id/);
    expect(search.values).toEqual(expect.arrayContaining(["2027-03-14", "2027-03-10"]));
    const i = search.values.indexOf("2027-03-14");
    expect(search.values.slice(i, i + 4)).toEqual(["2027-03-14", "2027-03-10", "2027-03-10", "2027-03-14"]);
  });

  it("suggest: short queries return empty groups without touching the database", async () => {
    const res = await api.request("GET", "/api/marinas/suggest?q=a&includeDirectory=true");
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ countries: [], states: [], cities: [], marinas: [] });
    expect(db.find(/FROM marinas/)).toHaveLength(0);
  });

  it("suggest: groups places (accent-insensitive, state codes) and marinas", async () => {
    db.on(/GROUP BY country, IFNULL/, [
      { country: "Mexico", state: "Quintana Roo", city: "Cancún", n: 3, bookable: 1 },
      { country: "United States", state: "FL", city: "Miami", n: 40, bookable: 0 },
      { country: "United States", state: "FL", city: "Fort Lauderdale", n: 30, bookable: 0 },
    ]);
    db.on(/SELECT id, slug, name, city, state, country, is_directory_only/, [
      { id: 7, slug: "marina-cancun", name: "Marina Cancún", city: "Cancún", state: "Quintana Roo", country: "Mexico", is_directory_only: 0 },
    ]);
    const res = await api.request("GET", "/api/marinas/suggest?q=cancun&includeDirectory=true");
    expect(res.status).toBe(200);
    expect(res.body.data.cities).toEqual([
      { city: "Cancún", state: "Quintana Roo", stateName: "Quintana Roo", country: "Mexico", count: 3, bookable: 1 },
    ]);
    expect(res.body.data.marinas[0]).toMatchObject({ slug: "marina-cancun", is_directory_only: false });
    const sql = db.find(/SELECT id, slug, name, city, state, country, is_directory_only/)[0];
    expect(sql.values).toEqual(["%cancun%", "cancun%"]);

    db.reset();
    db.on(/GROUP BY country, IFNULL/, [{ country: "United States", state: "FL", city: "Miami", n: 40, bookable: 0 }]);
    const fl = await api.request("GET", "/api/marinas/suggest?q=fl");
    expect(fl.body.data.states[0]).toMatchObject({ code: "FL", name: "Florida", country: "United States", count: 40 });
    expect(db.find(/SELECT id, slug, name/)[0].sql).toMatch(/is_directory_only = 0/);
  });

  it("suggest: LIKE wildcards in the query are escaped", async () => {
    await api.request("GET", "/api/marinas/suggest?q=50%25_off");
    expect(db.find(/SELECT id, slug, name/)[0].values[0]).toBe("%50\\%\\_off%");
  });

  it("popular destinations only count bookable marinas", async () => {
    await api.request("GET", "/api/marinas/popular-destinations?limit=4");
    const q = db.find(/AS marina_count/)[0];
    expect(q.sql).toMatch(/WHERE m\.is_active = 1 AND m\.is_directory_only = 0/);
  });
});

describe("sitemap", () => {
  it("lists static pages and every active marina, bookable first, XML-escaped", async () => {
    db.on(/SELECT slug, updated_at, is_directory_only FROM marinas/, [
      { slug: "marina-el-cid-mazatlan", updated_at: "2026-11-30 10:00:00", is_directory_only: 0 },
      { slug: "lambs-marina", updated_at: null, is_directory_only: 1 },
      { slug: "a&b", updated_at: null, is_directory_only: 1 },
    ]);
    const res = await api.request("GET", "/sitemap.xml");
    expect(res.status).toBe(200);
    const xml = String(res.body);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toMatch(/<loc>https?:\/\/[^<]+\/discover<\/loc>/);
    expect(xml).toMatch(/\/discover\/marina-el-cid-mazatlan<\/loc><lastmod>2026-11-30<\/lastmod>.*<priority>0\.9<\/priority>/);
    expect(xml).toMatch(/\/discover\/lambs-marina<\/loc><changefreq>weekly<\/changefreq><priority>0\.5<\/priority>/);
    expect(xml).toContain("/discover/a%26b</loc>");
    expect(xml).not.toMatch(/<loc>[^<]*&(?!amp;)[^<]*<\/loc>/);
    expect((xml.match(/<url>/g) || []).length).toBe(9 + 3);
  });
});

describe("discovery: lang=es returns Spanish catalogue names in the same fields", () => {
  it("filters: English by default (mobile app), Spanish with English fallback on lang=es", async () => {
    await api.request("GET", "/api/marinas/filters");
    expect(db.find(/FROM amenity_types/)[0].sql).not.toMatch(/name_es/);
    expect(db.find(/FROM marina_business_types/)[0].sql).not.toMatch(/_es/);

    db.reset();
    await api.request("GET", "/api/marinas/filters?lang=es");
    expect(db.find(/FROM amenity_types/)[0].sql).toMatch(/COALESCE\(NULLIF\(name_es, ''\), name\) AS name/);
    const bt = db.find(/FROM marina_business_types/)[0].sql;
    expect(bt).toMatch(/COALESCE\(NULLIF\(name_es, ''\), name\) AS name/);
    expect(bt).toMatch(/COALESCE\(NULLIF\(description_es, ''\), description\) AS description/);
    const sb = db.find(/FROM seabed_types/)[0].sql;
    expect(sb).toMatch(/COALESCE\(NULLIF\(name_es, ''\), name\) AS name/);
    expect(sb).toMatch(/holding_quality/);
  });

  it("search localizes the business type but keeps amenity names English (card icons key on them)", async () => {
    await api.request("GET", "/api/marinas/search?lang=es");
    const search = db.find(/FROM marinas m/).find((c) => /LIMIT/.test(c.sql))!.sql;
    expect(search).toMatch(/COALESCE\(NULLIF\(bt\.name_es, ''\), bt\.name\) as business_type_name/);
    expect(search).toMatch(/GROUP_CONCAT\(at\.name\)/);
  });

  it("marina detail localizes business type and amenity names on lang=es only", async () => {
    await api.request("GET", "/api/marinas/some-marina?lang=es");
    const es = db.find(/WHERE m\.slug = \?/)[0].sql;
    expect(es).toMatch(/GROUP_CONCAT\(COALESCE\(NULLIF\(at\.name_es, ''\), at\.name\)\)/);
    expect(es).toMatch(/bt\.name_es/);

    db.reset();
    await api.request("GET", "/api/marinas/some-marina");
    expect(db.find(/WHERE m\.slug = \?/)[0].sql).not.toMatch(/_es/);
  });
});
