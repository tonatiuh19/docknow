import { describe, expect, it } from "vitest";
import {
  bookingFlowContentPadClass,
  bookingFlowShowsStickyActions,
  bookingFlowShowsStickyChrome,
} from "./bookingFlowLayout";

describe("bookingFlowLayout", () => {
  it("keeps boat and pre-checkout actions in the sticky chrome above the legal strip", () => {
    expect(bookingFlowShowsStickyActions("boat")).toBe(true);
    expect(bookingFlowShowsStickyActions("pre-checkout")).toBe(true);
    expect(bookingFlowShowsStickyActions("payment")).toBe(false);
    expect(bookingFlowShowsStickyActions("result")).toBe(false);
  });

  it("hides the fixed chrome on the confirmation step so result CTAs stay clickable", () => {
    expect(bookingFlowShowsStickyChrome("boat")).toBe(true);
    expect(bookingFlowShowsStickyChrome("pre-checkout")).toBe(true);
    expect(bookingFlowShowsStickyChrome("payment")).toBe(true);
    expect(bookingFlowShowsStickyChrome("result")).toBe(false);
  });

  it("pads boat and pre-checkout more than payment so fields do not sit under Back/Continue", () => {
    const boatPad = bookingFlowContentPadClass("boat");
    const prePad = bookingFlowContentPadClass("pre-checkout");
    const payPad = bookingFlowContentPadClass("payment");

    expect(boatPad).toBe(prePad);
    expect(boatPad).toContain("pb-44");
    expect(payPad).toBe("pb-28");
    expect(bookingFlowContentPadClass("result")).toBe("pb-8");
  });
});
