import { expect, test, type Page, type Response } from "@playwright/test";

/**
 * Discover filters: every UI state is checked against what the API was asked and what it answered.
 * - request params  ⇄ URL params ⇄ visible controls
 * - API marinas      ⇄ rendered cards (same slugs, same order) and result count
 * - API data itself  ⇄ the filter semantics (sorted, bookable, located where asked)
 */

type Marina = {
  id: number;
  slug: string;
  name: string;
  city: string;
  state?: string;
  country: string;
  price_per_day: number;
  is_directory_only?: boolean | number;
};
type SearchResult = { params: URLSearchParams; marinas: Marina[]; total: number; hasMore: boolean };

const isSearch = (r: Response) => r.url().includes("/api/marinas/search") && r.request().method() === "GET";

/** Next /api/marinas/search answer (optionally the one whose params match). */
async function nextSearch(page: Page, match: (p: URLSearchParams) => boolean = () => true): Promise<SearchResult> {
  const res = await page.waitForResponse((r) => isSearch(r) && match(new URL(r.url()).searchParams), { timeout: 45_000 });
  expect(res.status(), `search ${res.url()}`).toBe(200);
  const body = await res.json();
  return {
    params: new URL(res.url()).searchParams,
    marinas: body.data.marinas,
    total: body.data.pagination.total,
    hasMore: !!body.data.pagination.hasMore,
  };
}

const cards = (page: Page) => page.getByTestId("marina-card");
const slugsOnScreen = (page: Page) =>
  cards(page).evaluateAll((els) => els.map((e) => (e.getAttribute("href") || "").replace("/discover/", "")));

/** Results settled: not busy, and the cards are exactly the API's marinas in the API's order. */
async function expectUiMatches(page: Page, result: SearchResult) {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  if (result.total === 0) {
    await expect(cards(page)).toHaveCount(0);
    return;
  }
  await expect(cards(page)).toHaveCount(result.marinas.length);
  expect(await slugsOnScreen(page)).toEqual(result.marinas.map((m) => m.slug));
  const count = new Intl.NumberFormat("en-US").format(result.total);
  await expect(page.getByRole("heading", { name: new RegExp(`^${count} results?`) })).toBeVisible();
}

const bookable = (m: Marina) => !m.is_directory_only;

async function openDiscover(page: Page, query = "") {
  const first = nextSearch(page);
  await page.goto(`/discover${query}`);
  return first;
}

async function pickSort(page: Page, label: string) {
  await page.getByRole("combobox").filter({ hasText: /Recommended|Price|Top|Name/ }).click();
  await page.getByRole("option", { name: label }).click();
}

test.describe("Discover: UI ⇄ API", () => {
  test("first load renders exactly what the API returned", async ({ page }) => {
    const r = await openDiscover(page);
    expect(r.params.get("limit")).toBe("20");
    expect(r.params.get("offset")).toBe("0");
    expect(r.total).toBeGreaterThan(0);
    await expectUiMatches(page, r);
    // Clean Discover keeps a clean URL.
    expect(new URL(page.url()).search).toBe("");
  });

  test("sort: price low → high is sent, kept in the URL and honoured", async ({ page }) => {
    await openDiscover(page);
    const sorted = nextSearch(page, (p) => p.get("sort") === "price_asc");
    await pickSort(page, "Price: Low");
    const r = await sorted;
    await expect(page).toHaveURL(/[?&]sort=price_asc/);
    await expectUiMatches(page, r);
    // Bookable marinas first, by price ascending.
    const prices = r.marinas.filter(bookable).map((m) => Number(m.price_per_day));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const firstDirectory = r.marinas.findIndex((m) => !bookable(m));
    if (firstDirectory >= 0) expect(r.marinas.slice(firstDirectory).every((m) => !bookable(m))).toBe(true);
  });

  test("sort by name is alphabetical", async ({ page }) => {
    const r = await openDiscover(page, "?sort=name");
    expect(r.params.get("sort")).toBe("name");
    await expectUiMatches(page, r);
    await expect(page.getByRole("combobox").filter({ hasText: "Name (A–Z)" })).toBeVisible();
    const names = r.marinas.map((m) => m.name);
    // MySQL collation (utf8mb4_unicode_ci) ≈ case/accent-insensitive.
    const collator = new Intl.Collator("en", { sensitivity: "base" });
    for (let i = 1; i < names.length; i++) expect(collator.compare(names[i - 1], names[i])).toBeLessThanOrEqual(0);
  });

  test("Bookable now: only bookable marinas, count matches the switch badge", async ({ page }) => {
    const all = await openDiscover(page);
    const on = nextSearch(page, (p) => p.get("bookableOnly") === "true");
    await page.locator("#discover-bookable-only").click();
    const r = await on;
    await expect(page).toHaveURL(/[?&]bookableOnly=1/);
    await expect(page.locator("#discover-bookable-only")).toHaveAttribute("data-state", "checked");
    expect(r.marinas.length).toBeGreaterThan(0);
    expect(r.marinas.every(bookable)).toBe(true);
    expect(r.total).toBeLessThanOrEqual(all.total);
    await expectUiMatches(page, r);
    await expect(cards(page).filter({ hasText: "Book now" })).toHaveCount(r.marinas.length);
    // The "(N)" next to the switch is the bookable total.
    await expect(page.locator('label[for="discover-bookable-only"]')).toContainText(
      `(${new Intl.NumberFormat("en-US").format(r.total)})`,
    );
    // Active-filter chip removes it again.
    const off = nextSearch(page, (p) => !p.has("bookableOnly"));
    await page.getByRole("button", { name: /Remove.*Bookable now/i }).first().click();
    const back = await off;
    await expect(page).not.toHaveURL(/bookableOnly/);
    expect(back.total).toBe(all.total);
    await expectUiMatches(page, back);
  });

  test("Where: suggestions come from the API and a picked city filters by it", async ({ page }) => {
    await openDiscover(page);
    await page.getByRole("button", { name: "Marina, city, state or country" }).click();
    const suggest = page.waitForResponse((r) => r.url().includes("/api/marinas/suggest"));
    await page.getByPlaceholder("Search marinas, cities, states…").fill("Mazatl");
    const sRes = await suggest;
    expect(sRes.status()).toBe(200);
    const s = (await sRes.json()).data as {
      cities: { country: string; state: string; city: string; count: number }[];
    };
    expect(s.cities.length, "Mazatlán is a known city").toBeGreaterThan(0);
    const city = s.cities[0];

    const filtered = nextSearch(page, (p) => p.get("city") === city.city);
    await page.getByRole("option", { name: new RegExp(city.city) }).first().click();
    const r = await filtered;
    expect(r.params.get("country")).toBe(city.country);
    if (city.state) expect(r.params.get("state")).toBe(city.state);
    expect(r.params.has("searchTerm")).toBe(false);
    await expect(page).toHaveURL(new RegExp(`city=${encodeURIComponent(city.city).replace(/%20/g, "(\\+|%20)")}`));
    expect(r.total).toBe(city.count);
    expect(r.marinas.every((m) => m.city === city.city)).toBe(true);
    await expectUiMatches(page, r);
    await expect(page.getByRole("button", { name: "Marina, city, state or country" })).toContainText(city.city);
  });

  test("free-text search falls back to searchTerm", async ({ page }) => {
    await openDiscover(page);
    await page.getByRole("button", { name: "Marina, city, state or country" }).click();
    await page.getByPlaceholder("Search marinas, cities, states…").fill("Vallarta");
    const searched = nextSearch(page, (p) => p.get("searchTerm") === "Vallarta");
    await page.getByRole("option", { name: /Vallarta/ }).first().press("Enter").catch(() => undefined);
    // First option is always "Search for …".
    const r = await searched;
    expect(r.params.has("city")).toBe(false);
    await expectUiMatches(page, r);
  });

  test("deep link + reload restore every filter", async ({ page }) => {
    const q = "?sort=price_desc&bookableOnly=1&minBoatLength=12";
    const r = await openDiscover(page, q);
    expect(r.params.get("sort")).toBe("price_desc");
    expect(r.params.get("bookableOnly")).toBe("true");
    expect(r.params.get("minBoatLength")).toBe("12");
    await expectUiMatches(page, r);
    await expect(page.locator("#discover-bookable-only")).toHaveAttribute("data-state", "checked");

    const again = nextSearch(page);
    await page.reload();
    const r2 = await again;
    expect(Object.fromEntries(r2.params)).toEqual(Object.fromEntries(r.params));
    await expectUiMatches(page, r2);
  });

  test("boat length: feet in the UI, meters to the API", async ({ page }) => {
    await openDiscover(page);
    const input = page.getByRole("spinbutton").or(page.getByRole("textbox", { name: /length/i })).first();
    const sent = nextSearch(page, (p) => p.has("minBoatLength"));
    await input.fill("40");
    await input.blur();
    const r = await sent;
    // 40 ft = 12.19 m.
    expect(Number(r.params.get("minBoatLength"))).toBeCloseTo(12.19, 1);
    await expect(page).toHaveURL(/minBoatLength=12\.19/);
    await expectUiMatches(page, r);
  });

  test("only both dates are sent; a lone check-in stays in the UI", async ({ page }) => {
    const lone = await openDiscover(page, "?checkIn=2027-03-10");
    expect(lone.params.has("checkIn")).toBe(false);
    const both = await openDiscover(page, "?checkIn=2027-03-10&checkOut=2027-03-14");
    expect(both.params.get("checkIn")).toBe("2027-03-10");
    expect(both.params.get("checkOut")).toBe("2027-03-14");
    await expectUiMatches(page, both);
    // Reversed range is dropped instead of sent.
    const bad = await openDiscover(page, "?checkIn=2027-03-14&checkOut=2027-03-10");
    expect(bad.params.has("checkOut")).toBe(false);
  });

  test("rapid filter changes: the screen always shows the last request", async ({ page }) => {
    await openDiscover(page);
    const finalReq = nextSearch(page, (p) => p.get("sort") === "name" && p.get("bookableOnly") === "true");
    const sw = page.locator("#discover-bookable-only");
    await sw.click();
    await sw.click();
    await sw.click();
    await pickSort(page, "Name (A–Z)");
    const r = await finalReq;
    // Give any stale answer time to (wrongly) land.
    await page.waitForTimeout(1500);
    await expectUiMatches(page, r);
    await expect(page).toHaveURL(/bookableOnly=1/);
    await expect(page).toHaveURL(/sort=name/);
  });

  test("load more appends the next page without duplicates", async ({ page }) => {
    const r = await openDiscover(page);
    test.skip(!r.hasMore, "only one page of marinas");
    await expectUiMatches(page, r);
    const more = nextSearch(page, (p) => p.get("offset") === "20");
    await page.getByRole("button", { name: /Load More Marinas/i }).click();
    const r2 = await more;
    const expected = [...r.marinas, ...r2.marinas].map((m) => m.slug);
    await expect(cards(page)).toHaveCount(expected.length);
    const onScreen = await slugsOnScreen(page);
    expect(onScreen).toEqual(expected);
    expect(new Set(onScreen).size).toBe(onScreen.length);
  });

  test("no results: friendly empty state, clear all brings marinas back", async ({ page }) => {
    const r = await openDiscover(page, "?searchTerm=zzqqxxnomarina");
    expect(r.total).toBe(0);
    await expect(page.getByRole("status").filter({ hasText: /Clear all filters/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /^0 results/ })).toBeVisible();
    const cleared = nextSearch(page, (p) => !p.has("searchTerm"));
    await page.getByRole("button", { name: "Clear all filters" }).click();
    const r2 = await cleared;
    expect(r2.total).toBeGreaterThan(0);
    await expect(page).not.toHaveURL(/searchTerm/);
    await expectUiMatches(page, r2);
  });

  test("API failure shows the retry state, retry recovers", async ({ page }) => {
    let fail = true;
    await page.route("**/api/marinas/search**", (route) =>
      fail ? route.fulfill({ status: 500, json: { success: false, error: "boom" } }) : route.continue(),
    );
    await page.goto("/discover");
    const alert = page.getByRole("alert");
    await expect(alert).toBeVisible();
    fail = false;
    const ok = nextSearch(page);
    await alert.getByRole("button").first().click();
    await expectUiMatches(page, await ok);
  });

  test("opening a marina and coming back keeps the filters", async ({ page }) => {
    const r = await openDiscover(page, "?sort=name");
    await expectUiMatches(page, r);
    await cards(page).first().click();
    await expect(page).toHaveURL(new RegExp(`/discover/${r.marinas[0].slug}`));
    const back = nextSearch(page);
    await page.goBack();
    const r2 = await back;
    expect(r2.params.get("sort")).toBe("name");
    await expectUiMatches(page, r2);
  });

  test("no horizontal overflow and filters reachable", async ({ page }) => {
    await openDiscover(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.locator("#discover-bookable-only")).toBeVisible();
  });
});
