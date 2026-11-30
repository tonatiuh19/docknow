import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { opsRequest } from "@/store/slices/opsHttp";
import type {
  InventoryItem,
  OutletMenu,
  Outlet,
  OutletKind,
  PosActiveStay,
  PosLineInput,
  PosPaymentMethod,
  PosSale,
  PosSettlement,
  PosSummary,
  Room,
  RoomBooking,
  RoomBookingStatus,
  RoomType,
  StockMovement,
  StockMovementReason,
} from "@shared/hospitality";

type ThunkCfg = { rejectValue: string; state: RootState };

interface HospitalityState {
  outlets: Outlet[];
  outletsLoading: boolean;
  inventory: InventoryItem[];
  stockValue: number;
  inventoryLoading: boolean;
  movements: Record<number, StockMovement[]>;
  menu: OutletMenu | null;
  menuLoading: boolean;
  stays: PosActiveStay[];
  sales: PosSale[];
  salesSummary: PosSummary | null;
  salesLoading: boolean;
  roomTypes: RoomType[];
  rooms: Room[];
  hotelLoading: boolean;
  roomBookings: RoomBooking[];
  roomBookingsLoading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: HospitalityState = {
  outlets: [],
  outletsLoading: false,
  inventory: [],
  stockValue: 0,
  inventoryLoading: false,
  movements: {},
  menu: null,
  menuLoading: false,
  stays: [],
  sales: [],
  salesSummary: null,
  salesLoading: false,
  roomTypes: [],
  rooms: [],
  hotelLoading: false,
  roomBookings: [],
  roomBookingsLoading: false,
  saving: false,
  error: null,
};

const req = <T,>(getState: () => unknown, cfg: Parameters<typeof opsRequest>[1], fallback: string) =>
  opsRequest<T>(getState, cfg, fallback);

/* ───────── Outlets ───────── */

export const fetchOutlets = createAsyncThunk<Outlet[], { marinaId: number }, ThunkCfg>(
  "hospitality/fetchOutlets",
  async (params, { getState, rejectWithValue }) => {
    const r = await req<{ outlets: Outlet[] }>(getState, { url: "/api/host/outlets", params }, "Could not load outlets");
    return r.ok ? r.data.outlets : rejectWithValue(r.error);
  },
);

export interface OutletInput {
  marinaId: number;
  outletId?: number;
  name: string;
  kind: OutletKind;
  description?: string | null;
  openingHours?: string | null;
  photoUrl?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  remove?: boolean;
}

export const saveOutlet = createAsyncThunk<Outlet[], OutletInput, ThunkCfg>(
  "hospitality/saveOutlet",
  async ({ outletId, remove, ...body }, { getState, rejectWithValue }) => {
    const r = await req<{ outlets: Outlet[] }>(
      getState,
      remove
        ? { url: `/api/host/outlets/${outletId}`, method: "DELETE", params: { marinaId: body.marinaId } }
        : { url: outletId ? `/api/host/outlets/${outletId}` : "/api/host/outlets", method: outletId ? "PATCH" : "POST", data: body },
      "Could not save outlet",
    );
    return r.ok ? r.data.outlets : rejectWithValue(r.error);
  },
);

/* ───────── Inventory ───────── */

export const fetchInventory = createAsyncThunk<
  { items: InventoryItem[]; stockValue: number },
  { marinaId: number; q?: string },
  ThunkCfg
>("hospitality/fetchInventory", async (params, { getState, rejectWithValue }) => {
  const r = await req<{ items: InventoryItem[]; stockValue: number }>(
    getState,
    { url: "/api/host/inventory", params },
    "Could not load inventory",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export interface InventoryItemInput {
  marinaId: number;
  itemId?: number;
  name: string;
  salePrice: number;
  sku?: string | null;
  barcode?: string | null;
  category?: string | null;
  unitLabel?: string | null;
  costPrice?: number | null;
  taxRate?: number;
  trackStock?: boolean;
  lowStockThreshold?: number | null;
  outletId?: number | null;
  isActive?: boolean;
  openingStock?: number;
}

export const saveInventoryItem = createAsyncThunk<InventoryItem, InventoryItemInput, ThunkCfg>(
  "hospitality/saveInventoryItem",
  async ({ itemId, ...body }, { getState, rejectWithValue }) => {
    const r = await req<{ item: InventoryItem }>(
      getState,
      { url: itemId ? `/api/host/inventory/${itemId}` : "/api/host/inventory", method: itemId ? "PATCH" : "POST", data: body },
      "Could not save item",
    );
    return r.ok ? r.data.item : rejectWithValue(r.error);
  },
);

export const recordStockMovement = createAsyncThunk<
  InventoryItem,
  { marinaId: number; itemId: number; reason: StockMovementReason; quantity: number; unitCost?: number | null; reference?: string },
  ThunkCfg
>("hospitality/recordStockMovement", async ({ itemId, ...body }, { getState, rejectWithValue }) => {
  const r = await req<{ item: InventoryItem }>(
    getState,
    { url: `/api/host/inventory/${itemId}/movements`, method: "POST", data: body },
    "Could not record movement",
  );
  return r.ok ? r.data.item : rejectWithValue(r.error);
});

export const fetchStockMovements = createAsyncThunk<
  { itemId: number; movements: StockMovement[] },
  { marinaId: number; itemId: number },
  ThunkCfg
>("hospitality/fetchStockMovements", async ({ marinaId, itemId }, { getState, rejectWithValue }) => {
  const r = await req<{ movements: StockMovement[] }>(
    getState,
    { url: `/api/host/inventory/${itemId}/movements`, params: { marinaId } },
    "Could not load movements",
  );
  return r.ok ? { itemId, movements: r.data.movements } : rejectWithValue(r.error);
});

/* ───────── Menus ───────── */

export const fetchOutletMenu = createAsyncThunk<OutletMenu, { marinaId: number; outletId: number }, ThunkCfg>(
  "hospitality/fetchOutletMenu",
  async ({ marinaId, outletId }, { getState, rejectWithValue }) => {
    const r = await req<{ menu: OutletMenu }>(
      getState,
      { url: `/api/host/outlets/${outletId}/menu`, params: { marinaId } },
      "Could not load menu",
    );
    return r.ok ? r.data.menu : rejectWithValue(r.error);
  },
);

export const saveMenuCategory = createAsyncThunk<
  OutletMenu,
  { marinaId: number; outletId: number; categoryId?: number; name?: string; sortOrder?: number; remove?: boolean },
  ThunkCfg
>("hospitality/saveMenuCategory", async ({ outletId, categoryId, remove, ...body }, { getState, rejectWithValue }) => {
  const base = `/api/host/outlets/${outletId}/menu/categories`;
  const r = await req<{ menu: OutletMenu }>(
    getState,
    remove
      ? { url: `${base}/${categoryId}`, method: "DELETE", params: { marinaId: body.marinaId } }
      : { url: categoryId ? `${base}/${categoryId}` : base, method: categoryId ? "PATCH" : "POST", data: body },
    "Could not save category",
  );
  return r.ok ? r.data.menu : rejectWithValue(r.error);
});

export interface MenuItemInput {
  marinaId: number;
  outletId: number;
  menuItemId?: number;
  remove?: boolean;
  name?: string;
  price?: number;
  categoryId?: number | null;
  description?: string | null;
  taxRate?: number;
  allergens?: string[];
  tags?: string[];
  photoUrl?: string | null;
  inventoryItemId?: number | null;
  isAvailable?: boolean;
  sortOrder?: number;
}

export const saveMenuItem = createAsyncThunk<OutletMenu, MenuItemInput, ThunkCfg>(
  "hospitality/saveMenuItem",
  async ({ outletId, menuItemId, remove, ...body }, { getState, rejectWithValue }) => {
    const base = `/api/host/outlets/${outletId}/menu/items`;
    const r = await req<{ menu: OutletMenu }>(
      getState,
      remove
        ? { url: `${base}/${menuItemId}`, method: "DELETE", params: { marinaId: body.marinaId } }
        : { url: menuItemId ? `${base}/${menuItemId}` : base, method: menuItemId ? "PATCH" : "POST", data: body },
      "Could not save menu item",
    );
    return r.ok ? r.data.menu : rejectWithValue(r.error);
  },
);

/* ───────── POS ───────── */

export const fetchPosStays = createAsyncThunk<PosActiveStay[], { marinaId: number; q?: string }, ThunkCfg>(
  "hospitality/fetchPosStays",
  async (params, { getState, rejectWithValue }) => {
    const r = await req<{ stays: PosActiveStay[] }>(getState, { url: "/api/host/pos/stays", params }, "Could not load stays");
    return r.ok ? r.data.stays : rejectWithValue(r.error);
  },
);

export const fetchPosSales = createAsyncThunk<
  { sales: PosSale[]; summary: PosSummary },
  { marinaId: number; date?: string; outletId?: number },
  ThunkCfg
>("hospitality/fetchPosSales", async (params, { getState, rejectWithValue }) => {
  const r = await req<{ sales: PosSale[]; summary: PosSummary }>(getState, { url: "/api/host/pos/sales", params }, "Could not load sales");
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const createPosSale = createAsyncThunk<
  { sale: PosSale; lowStock: Array<{ name: string; stockQty: number }> },
  {
    marinaId: number;
    outletId?: number | null;
    lines: PosLineInput[];
    settlement: PosSettlement;
    paymentMethod?: PosPaymentMethod;
    bookingId?: number;
    userId?: number;
    emailInvoice?: boolean;
    note?: string;
  },
  ThunkCfg
>("hospitality/createPosSale", async (body, { getState, rejectWithValue }) => {
  const r = await req<{ sale: PosSale; lowStock: Array<{ name: string; stockQty: number }> }>(
    getState,
    { url: "/api/host/pos/sales", method: "POST", data: body },
    "Could not record sale",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const voidPosSale = createAsyncThunk<PosSale, { marinaId: number; publicId: string }, ThunkCfg>(
  "hospitality/voidPosSale",
  async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
    const r = await req<{ sale: PosSale }>(
      getState,
      { url: `/api/host/pos/sales/${publicId}/void`, method: "POST", data: { marinaId } },
      "Could not void sale",
    );
    return r.ok ? r.data.sale : rejectWithValue(r.error);
  },
);

/* ───────── Hotel ───────── */

type HotelData = { roomTypes: RoomType[]; rooms: Room[] };

export const fetchHotel = createAsyncThunk<HotelData, { marinaId: number }, ThunkCfg>(
  "hospitality/fetchHotel",
  async (params, { getState, rejectWithValue }) => {
    const r = await req<HotelData>(getState, { url: "/api/host/hotel", params }, "Could not load rooms");
    return r.ok ? r.data : rejectWithValue(r.error);
  },
);

export const saveRoomType = createAsyncThunk<
  HotelData,
  {
    marinaId: number;
    roomTypeId?: number;
    remove?: boolean;
    name?: string;
    baseRate?: number;
    capacity?: number;
    taxRate?: number;
    description?: string | null;
    amenities?: string[];
    photoUrl?: string | null;
    isActive?: boolean;
  },
  ThunkCfg
>("hospitality/saveRoomType", async ({ roomTypeId, remove, ...body }, { getState, rejectWithValue }) => {
  const base = "/api/host/hotel/room-types";
  const r = await req<HotelData>(
    getState,
    remove
      ? { url: `${base}/${roomTypeId}`, method: "DELETE", params: { marinaId: body.marinaId } }
      : { url: roomTypeId ? `${base}/${roomTypeId}` : base, method: roomTypeId ? "PATCH" : "POST", data: body },
    "Could not save room type",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const saveRoom = createAsyncThunk<
  HotelData,
  {
    marinaId: number;
    roomId?: number;
    remove?: boolean;
    roomTypeId?: number;
    roomNumber?: string;
    floor?: string | null;
    status?: Room["status"];
    housekeeping?: Room["housekeeping"];
    notes?: string | null;
  },
  ThunkCfg
>("hospitality/saveRoom", async ({ roomId, remove, ...body }, { getState, rejectWithValue }) => {
  const base = "/api/host/hotel/rooms";
  const r = await req<HotelData>(
    getState,
    remove
      ? { url: `${base}/${roomId}`, method: "DELETE", params: { marinaId: body.marinaId } }
      : { url: roomId ? `${base}/${roomId}` : base, method: roomId ? "PATCH" : "POST", data: body },
    "Could not save room",
  );
  return r.ok ? r.data : rejectWithValue(r.error);
});

export const fetchRoomBookings = createAsyncThunk<
  RoomBooking[],
  { marinaId: number; from: string; to: string },
  ThunkCfg
>("hospitality/fetchRoomBookings", async (params, { getState, rejectWithValue }) => {
  const r = await req<{ bookings: RoomBooking[] }>(getState, { url: "/api/host/hotel/bookings", params }, "Could not load room bookings");
  return r.ok ? r.data.bookings : rejectWithValue(r.error);
});

export const saveRoomBooking = createAsyncThunk<
  RoomBooking,
  {
    marinaId: number;
    publicId?: string;
    roomId?: number;
    userId?: number;
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    nightlyRate?: number | null;
    berthBookingId?: number | null;
    notes?: string | null;
    status?: RoomBookingStatus;
  },
  ThunkCfg
>("hospitality/saveRoomBooking", async ({ publicId, ...body }, { getState, rejectWithValue }) => {
  const r = await req<{ booking: RoomBooking }>(
    getState,
    { url: publicId ? `/api/host/hotel/bookings/${publicId}` : "/api/host/hotel/bookings", method: publicId ? "PATCH" : "POST", data: body },
    "Could not save room booking",
  );
  return r.ok ? r.data.booking : rejectWithValue(r.error);
});

export const invoiceRoomBooking = createAsyncThunk<string, { marinaId: number; publicId: string }, ThunkCfg>(
  "hospitality/invoiceRoomBooking",
  async ({ marinaId, publicId }, { getState, rejectWithValue }) => {
    const r = await req<{ invoicePublicId: string }>(
      getState,
      { url: `/api/host/hotel/bookings/${publicId}/invoice`, method: "POST", data: { marinaId } },
      "Could not create invoice",
    );
    return r.ok ? r.data.invoicePublicId : rejectWithValue(r.error);
  },
);

/* ───────── Slice ───────── */

const hospitalitySlice = createSlice({
  name: "hospitality",
  initialState,
  reducers: {
    clearHospitalityError: (state) => {
      state.error = null;
    },
    setMenu: (state, action: PayloadAction<OutletMenu | null>) => {
      state.menu = action.payload;
    },
  },
  extraReducers: (builder) => {
    const pending = (key: keyof HospitalityState) => (state: HospitalityState) => {
      (state[key] as boolean) = true;
      state.error = null;
    };
    const failed = (key: keyof HospitalityState) => (state: HospitalityState, action: { payload?: string }) => {
      (state[key] as boolean) = false;
      state.error = action.payload || "Something went wrong";
    };
    builder
      .addCase(fetchOutlets.pending, pending("outletsLoading"))
      .addCase(fetchOutlets.fulfilled, (s, a) => {
        s.outletsLoading = false;
        s.outlets = a.payload;
      })
      .addCase(fetchOutlets.rejected, failed("outletsLoading"))
      .addCase(saveOutlet.pending, pending("saving"))
      .addCase(saveOutlet.fulfilled, (s, a) => {
        s.saving = false;
        s.outlets = a.payload;
      })
      .addCase(saveOutlet.rejected, failed("saving"))
      .addCase(fetchInventory.pending, pending("inventoryLoading"))
      .addCase(fetchInventory.fulfilled, (s, a) => {
        s.inventoryLoading = false;
        s.inventory = a.payload.items;
        s.stockValue = a.payload.stockValue;
      })
      .addCase(fetchInventory.rejected, failed("inventoryLoading"))
      .addCase(fetchStockMovements.fulfilled, (s, a) => {
        s.movements[a.payload.itemId] = a.payload.movements;
      })
      .addCase(fetchOutletMenu.pending, pending("menuLoading"))
      .addCase(fetchOutletMenu.fulfilled, (s, a) => {
        s.menuLoading = false;
        s.menu = a.payload;
      })
      .addCase(fetchOutletMenu.rejected, failed("menuLoading"))
      .addCase(fetchPosStays.fulfilled, (s, a) => {
        s.stays = a.payload;
      })
      .addCase(fetchPosSales.pending, pending("salesLoading"))
      .addCase(fetchPosSales.fulfilled, (s, a) => {
        s.salesLoading = false;
        s.sales = a.payload.sales;
        s.salesSummary = a.payload.summary;
      })
      .addCase(fetchPosSales.rejected, failed("salesLoading"))
      .addCase(fetchHotel.pending, pending("hotelLoading"))
      .addCase(fetchHotel.fulfilled, (s, a) => {
        s.hotelLoading = false;
        s.roomTypes = a.payload.roomTypes;
        s.rooms = a.payload.rooms;
      })
      .addCase(fetchHotel.rejected, failed("hotelLoading"))
      .addCase(fetchRoomBookings.pending, pending("roomBookingsLoading"))
      .addCase(fetchRoomBookings.fulfilled, (s, a) => {
        s.roomBookingsLoading = false;
        s.roomBookings = a.payload;
      })
      .addCase(fetchRoomBookings.rejected, failed("roomBookingsLoading"));

    const upsertItem = (s: HospitalityState, item: InventoryItem) => {
      const i = s.inventory.findIndex((x) => x.id === item.id);
      if (i >= 0) s.inventory[i] = item;
      else s.inventory.unshift(item);
    };
    for (const thunk of [saveInventoryItem, recordStockMovement]) {
      builder
        .addCase(thunk.pending, pending("saving"))
        .addCase(thunk.fulfilled, (s, a) => {
          s.saving = false;
          upsertItem(s, a.payload);
        })
        .addCase(thunk.rejected, failed("saving"));
    }
    for (const thunk of [saveMenuCategory, saveMenuItem]) {
      builder
        .addCase(thunk.pending, pending("saving"))
        .addCase(thunk.fulfilled, (s, a) => {
          s.saving = false;
          s.menu = a.payload;
        })
        .addCase(thunk.rejected, failed("saving"));
    }
    for (const thunk of [saveRoomType, saveRoom]) {
      builder
        .addCase(thunk.pending, pending("saving"))
        .addCase(thunk.fulfilled, (s, a) => {
          s.saving = false;
          s.roomTypes = a.payload.roomTypes;
          s.rooms = a.payload.rooms;
        })
        .addCase(thunk.rejected, failed("saving"));
    }
    builder
      .addCase(createPosSale.pending, pending("saving"))
      .addCase(createPosSale.fulfilled, (s, a) => {
        s.saving = false;
        s.sales.unshift(a.payload.sale);
      })
      .addCase(createPosSale.rejected, failed("saving"))
      .addCase(voidPosSale.fulfilled, (s, a) => {
        const i = s.sales.findIndex((x) => x.publicId === a.payload.publicId);
        if (i >= 0) s.sales[i] = a.payload;
      })
      .addCase(voidPosSale.rejected, (s, a) => {
        s.error = a.payload || "Could not void sale";
      })
      .addCase(saveRoomBooking.pending, pending("saving"))
      .addCase(saveRoomBooking.fulfilled, (s, a) => {
        s.saving = false;
        const i = s.roomBookings.findIndex((x) => x.publicId === a.payload.publicId);
        if (i >= 0) s.roomBookings[i] = a.payload;
        else s.roomBookings.push(a.payload);
      })
      .addCase(saveRoomBooking.rejected, failed("saving"))
      .addCase(invoiceRoomBooking.rejected, (s, a) => {
        s.error = a.payload || "Could not create invoice";
      });
  },
});

export const { clearHospitalityError, setMenu } = hospitalitySlice.actions;
export default hospitalitySlice.reducer;
