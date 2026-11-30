import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import {
  BERTHS_ROUTE,
  DOCUMENTS_ROUTES,
  MY_MARINA_ROUTES,
  MY_MARINA_SECTION_MAP,
} from "@/lib/myMarinaNav";

describe("My Marina nav wiring", () => {
  const sidebar = readFileSync(
    join(process.cwd(), "client/components/admin/AdminSidebar.tsx"),
    "utf8",
  );
  const routes = readFileSync(
    join(process.cwd(), "client/AppRoutes.tsx"),
    "utf8",
  );

  it("maps mock IA labels onto existing marina management sections", () => {
    expect(MY_MARINA_SECTION_MAP.pricing).toBe("pricing-config");
    expect(MY_MARINA_SECTION_MAP.utilities).toBe("amenities");
    expect(MY_MARINA_SECTION_MAP.towers).toBe("points");
    expect(MY_MARINA_SECTION_MAP.services).toBe("service-pricing");
    expect(MY_MARINA_SECTION_MAP.facilities).toBe("marina-features");
    expect(MY_MARINA_SECTION_MAP["nautic-club"]).toBe("marina-features");
    expect(BERTHS_ROUTE).toBe("/admin/slips");
  });

  it("nests My Marina + Documents in the dark sidebar", () => {
    expect(sidebar).toContain('t("admin.nav.myMarinaSection")');
    expect(sidebar).toContain('t("admin.nav.marinaGroup")');
    expect(sidebar).toContain('t("admin.nav.documentsGroup")');
    expect(sidebar).toContain('t("admin.nav.berths")');
    expect(sidebar).toContain('href: "/admin/slips"');
    expect(sidebar).toContain('href: "/admin/marina/pricing"');
    expect(sidebar).toContain('href: "/admin/documents/guest-review"');
    expect(sidebar).toContain('href: "/admin/documents/library"');
    expect(sidebar).toContain("nested:");
    expect(sidebar).toContain("ChevronDown");
  });

  it("registers dedicated My Marina and Documents routes", () => {
    for (const path of Object.values(MY_MARINA_ROUTES)) {
      expect(routes).toContain(`path="${path}"`);
    }
    for (const path of Object.values(DOCUMENTS_ROUTES)) {
      expect(routes).toContain(`path="${path}"`);
    }
    // Legacy hub kept for bookmarks
    expect(routes).toContain('path="/admin/marinas"');
    expect(routes).toContain('path="/admin/slips"');
  });
});
