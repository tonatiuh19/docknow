import { describe, expect, it } from "vitest";
import {
  absenceDays,
  assignedNightsFor,
  computeInvoiceTotals,
  contractInstallments,
  findRoomProposals,
  formatDocNumber,
  isInvoiceOverdue,
  neighbourPairs,
  nextRecurrenceDate,
  serviceLineTotal,
  subletGaps,
  validateAssignmentSegments,
  type PlannerOccupancy,
  type PlannerSlip,
} from "./marinaOps";

describe("computeInvoiceTotals", () => {
  it("applies per-line discount then tax", () => {
    const totals = computeInvoiceTotals([
      { description: "Berth", quantity: 10, unitPrice: 100, discountPercent: 10, taxRate: 0.16 },
      { description: "Water", quantity: 1, unitPrice: 30 },
    ]);
    expect(totals.subtotal).toBe(1030);
    expect(totals.discountTotal).toBe(100);
    expect(totals.taxTotal).toBe(144);
    expect(totals.total).toBe(1074);
    expect(totals.items[0].lineTotal).toBe(1044);
  });

  it("supports negative discount lines", () => {
    const totals = computeInvoiceTotals([
      { description: "Berth", quantity: 2, unitPrice: 50 },
      { description: "Coupon", quantity: 1, unitPrice: -20 },
    ]);
    expect(totals.total).toBe(80);
  });
});

describe("serviceLineTotal", () => {
  it("multiplies per-day services by nights and keeps fixed ones flat", () => {
    expect(serviceLineTotal("per_day", 50, 1, 19)).toBe(950);
    expect(serviceLineTotal("fixed", 150, 1, 19)).toBe(150);
    expect(serviceLineTotal("per_unit", 0.3, 120, 5)).toBe(36);
  });
});

describe("split stays", () => {
  it("counts assigned nights inside the stay", () => {
    expect(
      assignedNightsFor(
        [
          { fromDate: "2026-10-06", toDate: "2026-10-10" },
          { fromDate: "2026-10-12", toDate: "2026-10-30" },
        ],
        "2026-10-06",
        "2026-10-25",
      ),
    ).toBe(4 + 13);
  });

  it("rejects overlapping or out-of-range segments", () => {
    const stay = ["2026-10-06", "2026-10-25"] as const;
    expect(
      validateAssignmentSegments(
        [
          { slipId: 1, fromDate: "2026-10-06", toDate: "2026-10-12" },
          { slipId: 2, fromDate: "2026-10-12", toDate: "2026-10-25" },
        ],
        ...stay,
      ),
    ).toBeNull();
    expect(
      validateAssignmentSegments(
        [
          { slipId: 1, fromDate: "2026-10-06", toDate: "2026-10-12" },
          { slipId: 2, fromDate: "2026-10-11", toDate: "2026-10-25" },
        ],
        ...stay,
      ),
    ).toBe("overlap");
    expect(
      validateAssignmentSegments([{ slipId: 1, fromDate: "2026-10-01", toDate: "2026-10-12" }], ...stay),
    ).toBe("outside_stay");
  });
});

const slip = (id: number, num: string, len: number, width = 4, dock = 1): PlannerSlip => ({
  slipId: id,
  slipNumber: num,
  dockId: dock,
  dockName: "A",
  lengthMeters: len,
  widthMeters: width,
  depthMeters: 3,
  isActive: true,
});

describe("findRoomProposals", () => {
  const slips = [slip(1, "A-01", 10), slip(2, "A-02", 14), slip(3, "A-03", 16), slip(4, "A-04", 12)];
  const window = { from: "2026-10-06", to: "2026-10-10" };

  it("prefers the tightest free berth", () => {
    const res = findRoomProposals({ slips, occupancy: [], boat: { lengthMeters: 11.5 }, ...window });
    expect(res[0]).toMatchObject({ kind: "direct", slipNumber: "A-04" });
  });

  it("proposes moving a smaller boat to free a big berth", () => {
    const occupancy: PlannerOccupancy[] = [
      { slipId: 2, bookingId: 10, fromDate: "2026-10-01", toDate: "2026-10-20", boatName: "Small", boatLengthMeters: 9, boatWidthMeters: 3 },
      { slipId: 3, bookingId: 11, fromDate: "2026-10-01", toDate: "2026-10-20", boatName: "Big", boatLengthMeters: 15, boatWidthMeters: 4 },
    ];
    const res = findRoomProposals({
      slips: [slip(1, "A-01", 10), slip(2, "A-02", 14), slip(3, "A-03", 16)],
      occupancy,
      boat: { lengthMeters: 13 },
      ...window,
    });
    const move = res.find((p) => p.kind === "moves");
    expect(move).toMatchObject({ kind: "moves", slipNumber: "A-02" });
    expect(move && move.kind === "moves" ? move.moves[0].toSlipNumber : null).toBe("A-01");
  });

  it("joins neighbouring berths for a wide boat", () => {
    const res = findRoomProposals({
      slips: [slip(1, "A-01", 14, 4), slip(2, "A-02", 14, 4)],
      occupancy: [],
      boat: { lengthMeters: 12, widthMeters: 7 },
      ...window,
    });
    expect(res[0]).toMatchObject({ kind: "join", slipNumbers: ["A-01", "A-02"] });
  });

  it("treats sub-lettable occupancy as free", () => {
    const res = findRoomProposals({
      slips: [slip(1, "A-01", 14)],
      occupancy: [
        { slipId: 1, bookingId: 1, fromDate: "2026-01-01", toDate: "2026-12-31", boatName: "Away", boatLengthMeters: 12, boatWidthMeters: 4, sublettable: true },
      ],
      boat: { lengthMeters: 12 },
      ...window,
    });
    expect(res[0]).toMatchObject({ kind: "direct", slipId: 1 });
  });

  it("orders neighbours numerically", () => {
    const pairs = neighbourPairs([slip(3, "A-10", 10), slip(1, "A-2", 10), slip(2, "A-9", 10)]);
    expect(pairs.map(([a, b]) => `${a.slipNumber}|${b.slipNumber}`)).toEqual(["A-2|A-9", "A-9|A-10"]);
  });
});

describe("subletGaps", () => {
  it("returns the free nights of an absence", () => {
    expect(
      subletGaps({
        fromDate: "2026-07-01",
        toDate: "2026-07-31",
        sublets: [{ bookingId: 1, fromDate: "2026-07-05", toDate: "2026-07-10", guestName: null }],
      }),
    ).toEqual([
      { fromDate: "2026-07-01", toDate: "2026-07-05", nights: 4 },
      { fromDate: "2026-07-10", toDate: "2026-07-31", nights: 21 },
    ]);
  });
});

describe("recurrence + misc", () => {
  it("computes next occurrence dates", () => {
    expect(nextRecurrenceDate("2026-10-06", "daily")).toBe("2026-10-07");
    expect(nextRecurrenceDate("2026-10-06", "weekly", 2)).toBe("2026-10-20");
    expect(nextRecurrenceDate("2026-01-31", "monthly")).toBe("2026-02-28");
  });

  it("counts inclusive absence days and installments", () => {
    expect(absenceDays("2026-07-01", "2026-07-07")).toBe(7);
    expect(contractInstallments("2026-01-01", "2027-01-01", "monthly")).toBe(12);
    expect(contractInstallments("2026-01-01", "2027-01-01", "quarterly")).toBe(4);
  });

  it("formats document numbers and overdue state", () => {
    expect(formatDocNumber("INV", 2026, 7)).toBe("INV-2026-0007");
    expect(
      isInvoiceOverdue({ status: "sent", dueDate: "2026-10-01", docType: "invoice" }, "2026-10-16"),
    ).toBe(true);
    expect(
      isInvoiceOverdue({ status: "sent", dueDate: "2026-10-01", docType: "quote" }, "2026-10-16"),
    ).toBe(false);
  });
});
