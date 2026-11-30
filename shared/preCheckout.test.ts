import { describe, expect, it } from "vitest";
import {
  arrivalDocsCtaLabel,
  arrivalDocsStatusFromCounts,
  arrivalDocsStatusLabel,
  canFillPreCheckoutLater,
  isFmmPreCheckoutStep,
  isPreCheckoutStepComplete,
} from "./preCheckout";

const cabotage = {
  id: 10,
  title: "Arrival documents (cabotage)",
  allow_later: true,
  is_required: true,
  fields: [
    { id: 1, field_type: "select", is_required: true },
    { id: 2, field_type: "file", is_required: true },
    { id: 3, field_type: "file", is_required: false },
  ],
};

describe("preCheckout deferral", () => {
  it("treats FMM concierge steps as post-checkout FMM", () => {
    expect(
      isFmmPreCheckoutStep({
        title: "Mexico FMM Concierge",
        external_validation: { mode: "fmm_concierge" },
      }),
    ).toBe(true);
    expect(isFmmPreCheckoutStep({ title: "Arrival documents (cabotage)" })).toBe(
      false,
    );
  });

  it("requires every required field before a step is complete", () => {
    expect(isPreCheckoutStepComplete(cabotage, {}, {})).toBe(false);
    expect(
      isPreCheckoutStepComplete(
        cabotage,
        { 1: "Foreign-flagged (extranjera)" },
        { 2: { files: [{ path: "/x.pdf" }] } },
      ),
    ).toBe(true);
  });

  it("allows fill-later only when incomplete steps are deferrable", () => {
    expect(canFillPreCheckoutLater([cabotage], {}, {})).toBe(true);
    expect(
      canFillPreCheckoutLater(
        [{ ...cabotage, allow_later: false, title: "Insurance" }],
        {},
        {},
      ),
    ).toBe(false);
  });

  it("maps reservation arrival-doc counts like FMM pending/complete", () => {
    expect(arrivalDocsStatusFromCounts(0, 0)).toBeNull();
    expect(arrivalDocsStatusFromCounts(1, 0)).toBe("not_started");
    expect(arrivalDocsStatusFromCounts(2, 0, 1)).toBe("in_progress");
    expect(arrivalDocsStatusFromCounts(1, 1)).toBe("complete");
    expect(arrivalDocsCtaLabel("not_started")).toBe(
      "Complete arrival documents",
    );
    expect(arrivalDocsStatusLabel("not_started")).toBe("Fill before arrival");
    expect(arrivalDocsStatusLabel("complete")).toBe("Submitted");
  });
});
