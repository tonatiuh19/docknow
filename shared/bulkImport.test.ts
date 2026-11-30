import { describe, expect, it } from "vitest";
import {
  buildCommitResultsCsv,
  buildPreviewReportCsv,
  filterPreviewRows,
  type BulkImportRowPreview,
} from "./bulkImport";

const rows: BulkImportRowPreview[] = [
  {
    row_number: 2,
    status: "will_create",
    display_name: "Jane Skipper",
    email: "jane@example.com",
    phone: "5551112222",
  },
  {
    row_number: 3,
    status: "skipped",
    display_name: "Existing Guest",
    email: "old@example.com",
    message: "Already a client at this marina",
  },
  {
    row_number: 4,
    status: "error",
    display_name: "Bad Row",
    email: "not-an-email",
    message: "email is invalid",
  },
];

describe("filterPreviewRows", () => {
  it("filters by status and search", () => {
    expect(filterPreviewRows(rows, "ready", "").map((r) => r.row_number)).toEqual([
      2,
    ]);
    expect(filterPreviewRows(rows, "error", "invalid")[0]?.row_number).toBe(4);
    expect(filterPreviewRows(rows, "all", "skipper")).toHaveLength(1);
  });
});

describe("bulk import CSV reports", () => {
  it("omits ready rows from the error report", () => {
    const csv = buildPreviewReportCsv(rows);
    expect(csv).toContain("skipped");
    expect(csv).toContain("error");
    expect(csv).not.toContain("jane@example.com");
  });

  it("escapes quotes in commit results", () => {
    const csv = buildCommitResultsCsv([
      {
        row_number: 2,
        status: "error",
        message: 'Say "hello"',
      },
    ]);
    expect(csv).toContain('"Say ""hello"""');
  });
});
