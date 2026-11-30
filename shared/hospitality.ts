/**
 * Marina hospitality & retail — outlets, inventory, menus, POS and hotel
 * rooms (host back-office). API imports types only; it keeps an inline copy
 * of `posLineTotal`.
 */
import { nightsBetween, roundMoney } from "./marinaOps";

export type OutletKind = "restaurant" | "bar" | "cafe" | "shop" | "fuel" | "front_desk" | "other";
export const OUTLET_KINDS: OutletKind[] = ["restaurant", "bar", "cafe", "shop", "fuel", "front_desk", "other"];

export interface Outlet {
  id: number;
  name: string;
  kind: OutletKind;
  description: string | null;
  openingHours: string | null;
  photoUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  menuItemCount: number;
}

export interface InventoryItem {
  id: number;
  outletId: number | null;
  outletName: string | null;
  sku: string | null;
  barcode: string | null;
  name: string;
  category: string | null;
  unitLabel: string | null;
  salePrice: number;
  costPrice: number | null;
  taxRate: number;
  trackStock: boolean;
  stockQty: number;
  lowStockThreshold: number | null;
  isActive: boolean;
}

export type StockMovementReason = "purchase" | "sale" | "adjustment" | "waste" | "return" | "count";
export const STOCK_MOVEMENT_REASONS: StockMovementReason[] = ["purchase", "adjustment", "waste", "return", "count", "sale"];

export interface StockMovement {
  id: number;
  qtyDelta: number;
  reason: StockMovementReason;
  unitCost: number | null;
  reference: string | null;
  stockAfter: number;
  hostName: string | null;
  createdAt: string;
}

export type StockLevel = "untracked" | "out" | "low" | "ok";

export function stockLevel(item: Pick<InventoryItem, "trackStock" | "stockQty" | "lowStockThreshold">): StockLevel {
  if (!item.trackStock) return "untracked";
  if (item.stockQty <= 0) return "out";
  if (item.lowStockThreshold != null && item.stockQty <= item.lowStockThreshold) return "low";
  return "ok";
}

/** Gross margin % from sale and cost price (null when unknown). */
export function marginPercent(salePrice: number, costPrice: number | null): number | null {
  if (costPrice == null || !(salePrice > 0)) return null;
  return Math.round(((salePrice - costPrice) / salePrice) * 1000) / 10;
}

export interface MenuCategory {
  id: number;
  name: string;
  sortOrder: number;
}

export const MENU_ALLERGENS = [
  "gluten",
  "dairy",
  "eggs",
  "fish",
  "shellfish",
  "nuts",
  "peanuts",
  "soy",
  "sesame",
  "celery",
  "mustard",
  "sulphites",
] as const;
export type MenuAllergen = (typeof MENU_ALLERGENS)[number];

export const MENU_TAGS = ["vegan", "vegetarian", "spicy", "gluten_free", "chef", "new"] as const;
export type MenuTag = (typeof MENU_TAGS)[number];

export interface MenuItem {
  id: number;
  categoryId: number | null;
  name: string;
  description: string | null;
  price: number;
  taxRate: number;
  allergens: MenuAllergen[];
  tags: MenuTag[];
  photoUrl: string | null;
  inventoryItemId: number | null;
  isAvailable: boolean;
  sortOrder: number;
}

export interface OutletMenu {
  outlet: Outlet;
  categories: MenuCategory[];
  items: MenuItem[];
}

export type PosSettlement = "paid" | "charged_to_stay" | "invoiced";
export type PosPaymentMethod = "cash" | "card" | "transfer" | "other";

export interface PosLineInput {
  source: "inventory" | "menu" | "custom";
  inventoryItemId?: number | null;
  menuItemId?: number | null;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

/** Tax-inclusive line total (price × qty × (1 + tax)), cents-rounded. */
export function posLineTotal(line: Pick<PosLineInput, "quantity" | "unitPrice" | "taxRate">): number {
  const net = roundMoney((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0));
  return roundMoney(net + roundMoney(net * (Number(line.taxRate) || 0)));
}

export function posTotals(lines: Array<Pick<PosLineInput, "quantity" | "unitPrice" | "taxRate">>) {
  let subtotal = 0;
  let tax = 0;
  for (const l of lines) {
    const net = roundMoney((Number(l.quantity) || 0) * (Number(l.unitPrice) || 0));
    subtotal += net;
    tax += roundMoney(net * (Number(l.taxRate) || 0));
  }
  subtotal = roundMoney(subtotal);
  tax = roundMoney(tax);
  return { subtotal, taxTotal: tax, total: roundMoney(subtotal + tax) };
}

export interface PosSale {
  publicId: string;
  saleNumber: string;
  outletName: string | null;
  settlement: PosSettlement;
  status: "completed" | "void";
  paymentMethod: PosPaymentMethod | null;
  clientName: string | null;
  slipNumber: string | null;
  bookingId: number | null;
  invoicePublicId: string | null;
  total: number;
  lineCount: number;
  hostName: string | null;
  createdAt: string;
}

export interface PosActiveStay {
  bookingId: number;
  userId: number;
  guestName: string;
  boatName: string | null;
  slipNumber: string | null;
  checkInDate: string;
  checkOutDate: string;
}

export interface PosSummary {
  salesCount: number;
  revenue: number;
  chargedToStays: number;
  invoiced: number;
}

export interface RoomType {
  id: number;
  name: string;
  description: string | null;
  capacity: number;
  baseRate: number;
  taxRate: number;
  amenities: string[];
  photoUrl: string | null;
  isActive: boolean;
  roomCount: number;
}

export type RoomHousekeeping = "clean" | "dirty" | "inspected";

export interface Room {
  id: number;
  roomTypeId: number;
  roomTypeName: string;
  roomNumber: string;
  floor: string | null;
  status: "available" | "out_of_service";
  housekeeping: RoomHousekeeping;
  notes: string | null;
}

export type RoomBookingStatus = "reserved" | "checked_in" | "checked_out" | "cancelled" | "no_show";

export interface RoomBooking {
  publicId: string;
  bookingNumber: string;
  roomId: number;
  roomNumber: string;
  roomTypeName: string;
  userId: number;
  guestName: string | null;
  guestEmail: string | null;
  berthBookingId: number | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  nightlyRate: number;
  total: number;
  status: RoomBookingStatus;
  notes: string | null;
  invoicePublicId: string | null;
  createdAt: string;
}

export const ACTIVE_ROOM_STATUSES: RoomBookingStatus[] = ["reserved", "checked_in"];

/** True when [aIn, aOut) and [bIn, bOut) share at least one night. */
export function staysOverlap(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && bIn < aOut;
}

export function roomStayTotal(checkIn: string, checkOut: string, nightlyRate: number): number {
  return roundMoney(nightsBetween(checkIn, checkOut) * (Number(nightlyRate) || 0));
}

/** Rooms of a type free for the whole stay (ignoring cancelled / no-show). */
export function freeRooms(
  rooms: Room[],
  bookings: Array<Pick<RoomBooking, "roomId" | "checkIn" | "checkOut" | "status">>,
  checkIn: string,
  checkOut: string,
  roomTypeId?: number | null,
): Room[] {
  return rooms.filter(
    (r) =>
      r.status === "available" &&
      (!roomTypeId || r.roomTypeId === roomTypeId) &&
      !bookings.some(
        (b) =>
          b.roomId === r.id &&
          ACTIVE_ROOM_STATUSES.includes(b.status) &&
          staysOverlap(b.checkIn, b.checkOut, checkIn, checkOut),
      ),
  );
}

/** Occupancy % of rooms for one night. */
export function occupancyForNight(
  rooms: Room[],
  bookings: Array<Pick<RoomBooking, "roomId" | "checkIn" | "checkOut" | "status">>,
  night: string,
): number {
  const sellable = rooms.filter((r) => r.status === "available");
  if (!sellable.length) return 0;
  const taken = sellable.filter((r) =>
    bookings.some((b) => b.roomId === r.id && ACTIVE_ROOM_STATUSES.includes(b.status) && b.checkIn <= night && b.checkOut > night),
  ).length;
  return Math.round((taken / sellable.length) * 100);
}
