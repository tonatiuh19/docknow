import { describe, expect, it } from "vitest";
import {
  HOST_REPORT_CATALOG,
  REPORT_EXPORT_MAX_ROWS,
  REPORT_QUERY_MAX_RULES,
  buildReportCsv,
  filterCompleteHostReportRules,
  getHostReportCatalogItem,
  isHostReportId,
  isHostReportRuleComplete,
  operatorsForFieldType,
  parseReportDateInput,
  reportExportFilename,
  validateHostReportQueryRules,
  validateReportDateRange,
} from "./reports";

describe("host reports catalog", () => {
  it("exposes the full report pack", () => {
    const ids = HOST_REPORT_CATALOG.map((r) => r.id);
    expect(ids).toEqual([
      "bookings",
      "payments",
      "clients",
      "visitors",
      "occupancy",
      "pre_checkout",
      "fmm",
      "support",
    ]);
    expect(HOST_REPORT_CATALOG.every((r) => r.availability === "ready")).toBe(
      true,
    );
  });

  it("validates report ids", () => {
    expect(isHostReportId("bookings")).toBe(true);
    expect(isHostReportId("nope")).toBe(false);
    expect(getHostReportCatalogItem("payments")?.defaultSortBy).toBe(
      "booking_date",
    );
  });

  it("keeps enumValues on filterable enum status columns", () => {
    for (const id of ["bookings", "payments", "fmm", "support"] as const) {
      const report = getHostReportCatalogItem(id)!;
      const statusCol = report.columns.find((c) => c.key === "status");
      expect(statusCol?.type).toBe("enum");
      expect(statusCol?.enumValues?.length).toBeGreaterThan(0);
    }
  });
});

describe("validateHostReportQueryRules", () => {
  const bookings = getHostReportCatalogItem("bookings")!;

  it("accepts valid rules and rejects unknown fields", () => {
    const ok = validateHostReportQueryRules(bookings, [
      { field: "status", op: "eq", value: "confirmed" },
      { field: "total_amount", op: "between", value: 10, valueTo: 500 },
    ]);
    expect(ok.ok).toBe(true);

    const bad = validateHostReportQueryRules(bookings, [
      { field: "not_a_column", op: "eq", value: "x" },
    ]);
    expect(bad.ok).toBe(false);
  });

  it("enforces max rules and required values", () => {
    const tooMany = validateHostReportQueryRules(
      bookings,
      Array.from({ length: REPORT_QUERY_MAX_RULES + 1 }, () => ({
        field: "status",
        op: "eq" as const,
        value: "confirmed",
      })),
    );
    expect(tooMany.ok).toBe(false);

    const missing = validateHostReportQueryRules(bookings, [
      { field: "guest_name", op: "contains", value: "" },
    ]);
    expect(missing.ok).toBe(false);
  });

  it("restricts operators by field type", () => {
    expect(operatorsForFieldType("string")).toContain("contains");
    expect(operatorsForFieldType("boolean")).not.toContain("contains");
    const badOp = validateHostReportQueryRules(bookings, [
      { field: "status", op: "contains", value: "x" },
    ]);
    expect(badOp.ok).toBe(false);
  });
});

describe("incomplete query rules", () => {
  it("filters incomplete rules so auto-fetch can omit them", () => {
    expect(
      isHostReportRuleComplete({
        field: "status",
        op: "eq",
        value: "",
      }),
    ).toBe(false);
    expect(
      isHostReportRuleComplete({
        field: "status",
        op: "is_null",
      }),
    ).toBe(true);
    expect(
      filterCompleteHostReportRules([
        { field: "status", op: "eq", value: "" },
        { field: "guest_name", op: "contains", value: "Ada" },
        { field: "total_amount", op: "between", value: 1, valueTo: "" },
      ]),
    ).toEqual([{ field: "guest_name", op: "contains", value: "Ada" }]);
  });
});

describe("report csv helpers", () => {
  it("builds CSV and filenames", () => {
    const report = getHostReportCatalogItem("visitors")!;
    const csv = buildReportCsv(report.columns, [
      { date: "2026-09-01", views: 12, unique_visitors: 4 },
      { date: "2026-09-02", views: 3, unique_visitors: 2 },
    ]);
    expect(csv.split("\n")[0]).toBe("date,views,unique_visitors");
    expect(csv).toContain("2026-09-01,12,4");
    expect(
      reportExportFilename("visitors", 31, new Date("2026-09-16T12:00:00Z")),
    ).toBe("docknow-visitors-marina-31-20260916.csv");
    expect(REPORT_EXPORT_MAX_ROWS).toBe(5000);
  });

  it("parses report dates and rejects inverted ranges", () => {
    expect(parseReportDateInput("2026-01-02")).toBe("2026-01-02");
    expect(parseReportDateInput("01/02/2026")).toBeNull();
    expect(parseReportDateInput("")).toBeNull();
    expect(validateReportDateRange("2026-09-10", "2026-09-01")).toMatch(
      /startDate/,
    );
    expect(validateReportDateRange("2026-09-01", "2026-09-10")).toBeNull();
  });
});
