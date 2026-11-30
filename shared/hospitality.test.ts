import { describe, expect, it } from "vitest";
import {
  freeRooms,
  marginPercent,
  occupancyForNight,
  posLineTotal,
  posTotals,
  roomStayTotal,
  staysOverlap,
  stockLevel,
  type Room,
} from "./hospitality";

const room = (id: number, typeId = 1, status: Room["status"] = "available"): Room => ({
  id,
  roomTypeId: typeId,
  roomTypeName: "Double",
  roomNumber: String(100 + id),
  floor: "1",
  status,
  housekeeping: "clean",
  notes: null,
});

describe("stock", () => {
  it("classifies stock levels", () => {
    expect(stockLevel({ trackStock: false, stockQty: 0, lowStockThreshold: 5 })).toBe("untracked");
    expect(stockLevel({ trackStock: true, stockQty: 0, lowStockThreshold: 5 })).toBe("out");
    expect(stockLevel({ trackStock: true, stockQty: 3, lowStockThreshold: 5 })).toBe("low");
    expect(stockLevel({ trackStock: true, stockQty: 30, lowStockThreshold: 5 })).toBe("ok");
  });

  it("computes margin", () => {
    expect(marginPercent(10, 6)).toBe(40);
    expect(marginPercent(10, null)).toBeNull();
  });
});

describe("POS totals", () => {
  it("adds tax per line", () => {
    expect(posLineTotal({ quantity: 2, unitPrice: 4.5, taxRate: 0.16 })).toBe(10.44);
    expect(posTotals([
      { quantity: 2, unitPrice: 4.5, taxRate: 0.16 },
      { quantity: 1, unitPrice: 10, taxRate: 0 },
    ])).toEqual({ subtotal: 19, taxTotal: 1.44, total: 20.44 });
  });
});

describe("rooms", () => {
  const bookings = [
    { roomId: 1, checkIn: "2026-10-10", checkOut: "2026-10-12", status: "reserved" as const },
    { roomId: 2, checkIn: "2026-10-10", checkOut: "2026-10-12", status: "cancelled" as const },
  ];

  it("detects overlapping nights (checkout day is free)", () => {
    expect(staysOverlap("2026-10-10", "2026-10-12", "2026-10-12", "2026-10-14")).toBe(false);
    expect(staysOverlap("2026-10-10", "2026-10-12", "2026-10-11", "2026-10-14")).toBe(true);
  });

  it("lists free rooms ignoring cancelled and out-of-service", () => {
    const rooms = [room(1), room(2), room(3, 1, "out_of_service"), room(4, 2)];
    expect(freeRooms(rooms, bookings, "2026-10-11", "2026-10-13", 1).map((r) => r.id)).toEqual([2]);
    expect(freeRooms(rooms, bookings, "2026-10-12", "2026-10-13").map((r) => r.id)).toEqual([1, 2, 4]);
  });

  it("computes occupancy and totals", () => {
    expect(occupancyForNight([room(1), room(2)], bookings, "2026-10-10")).toBe(50);
    expect(roomStayTotal("2026-10-10", "2026-10-13", 120)).toBe(360);
  });
});
