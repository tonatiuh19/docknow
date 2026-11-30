import { describe, expect, it } from "vitest";
import {
  canConfirmPreconfirmBooking,
  canReviewDocReviewItemId,
  countMissingDocReviewItems,
  countSubmittedPendingDocReviewItems,
  isDocReviewItemMissing,
  summarizeDocReviews,
  type DocReviewItem,
} from "./bookingReview";

const items: DocReviewItem[] = [
  {
    id: "file:1",
    type: "file",
    fieldId: 1,
    fieldLabel: "Insurance",
    stepId: 10,
    filePath: "/insurance.pdf",
    isRequired: true,
    reviewStatus: "approved",
  },
  {
    id: "field:2",
    type: "field",
    fieldId: 2,
    fieldLabel: "Vessel flag",
    stepId: 10,
    fieldValue: "Foreign-flagged",
    isRequired: true,
    reviewStatus: "pending",
  },
];

describe("bookingReview", () => {
  it("summarizes per-item review counts", () => {
    expect(summarizeDocReviews(items)).toMatchObject({
      total: 2,
      pending: 1,
      approved: 1,
      requiredTotal: 2,
      requiredApproved: 1,
    });
  });

  it("blocks confirm until all required items are approved", () => {
    expect(canConfirmPreconfirmBooking(items)).toBe(false);
    expect(
      canConfirmPreconfirmBooking(
        items.map((item) =>
          item.fieldId === 2
            ? { ...item, reviewStatus: "approved" as const }
            : item,
        ),
      ),
    ).toBe(true);
  });

  it("allows confirm when marina has no required doc steps", () => {
    expect(canConfirmPreconfirmBooking([])).toBe(true);
  });

  it("detects missing uploads without file or field content", () => {
    expect(
      isDocReviewItemMissing({
        id: "file:missing:9",
        type: "file",
        fieldLabel: "Vessel flag",
      } as DocReviewItem),
    ).toBe(true);
    expect(
      isDocReviewItemMissing({
        id: "file:12",
        type: "file",
        filePath: "/uploads/flag.pdf",
        fileName: "flag.pdf",
      } as DocReviewItem),
    ).toBe(false);
  });

  it("counts missing vs submitted pending separately", () => {
    const mixed: DocReviewItem[] = [
      {
        id: "file:missing:1",
        type: "file",
        fieldId: 1,
        fieldLabel: "Insurance",
        stepId: 1,
        isRequired: true,
        reviewStatus: "pending",
      },
      {
        id: "file:2",
        type: "file",
        fieldId: 2,
        fieldLabel: "Passport",
        stepId: 1,
        filePath: "/a.pdf",
        isRequired: true,
        reviewStatus: "pending",
      },
    ];
    expect(countMissingDocReviewItems(mixed)).toBe(1);
    expect(countSubmittedPendingDocReviewItems(mixed)).toBe(1);
  });

  it("blocks confirm when required items are still missing uploads", () => {
    const missingRequired: DocReviewItem[] = [
      {
        id: "file:missing:1",
        type: "file",
        fieldId: 1,
        fieldLabel: "Insurance",
        stepId: 1,
        isRequired: true,
        reviewStatus: "pending",
      },
      {
        id: "file:2",
        type: "file",
        fieldId: 2,
        fieldLabel: "Flag",
        stepId: 1,
        filePath: "/a.pdf",
        isRequired: true,
        reviewStatus: "approved",
      },
    ];
    expect(canConfirmPreconfirmBooking(missingRequired)).toBe(false);
  });

  it("allows confirm when all required items uploaded and approved", () => {
    expect(
      canConfirmPreconfirmBooking([
        {
          id: "file:1",
          type: "file",
          fieldId: 1,
          fieldLabel: "Insurance",
          stepId: 1,
          filePath: "/a.pdf",
          isRequired: true,
          reviewStatus: "approved",
        },
      ]),
    ).toBe(true);
  });

  it("rejects review actions on missing placeholder ids", () => {
    expect(canReviewDocReviewItemId("file:missing:9")).toBe(false);
    expect(canReviewDocReviewItemId("file:12")).toBe(true);
  });
});
