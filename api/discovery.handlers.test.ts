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
