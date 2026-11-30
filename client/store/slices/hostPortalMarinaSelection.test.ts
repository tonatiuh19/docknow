import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import type { HostPortalMarina } from "@shared/api";
import type { HostDashboardStats } from "@shared/hostDashboard";

const SELECTED_MARINA_KEY = "docknow_host_portal_marina_id";

function stubLocalStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  });
}

function marina(
  overrides: Partial<HostPortalMarina> & Pick<HostPortalMarina, "id" | "name">,
): HostPortalMarina {
  return {
    slug: overrides.slug ?? `marina-${overrides.id}`,
    city: overrides.city ?? "City",
    state: overrides.state ?? null,
    country: overrides.country ?? "US",
    portal_logo_url: null,
    portal_accent_color: null,
    host_role: overrides.host_role ?? "staff",
    ...overrides,
  };
}

describe("pickDefaultMarinaId", () => {
  beforeEach(() => {
    stubLocalStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("keeps the current selection when still in the list", async () => {
    const { pickDefaultMarinaId } = await import("./hostPortalSlice");
    const list = [
      marina({ id: 1, name: "Golden Gate", host_role: "primary" }),
      marina({ id: 30, name: "Marina Vallarta", host_role: "primary" }),
    ];
    expect(pickDefaultMarinaId(list, 30)).toBe(30);
  });

  it("uses stored selection when current is null", async () => {
    localStorage.setItem(SELECTED_MARINA_KEY, "30");
    const { pickDefaultMarinaId } = await import("./hostPortalSlice");
    const list = [
      marina({ id: 1, name: "Golden Gate", host_role: "primary" }),
      marina({ id: 30, name: "Marina Vallarta", host_role: "primary" }),
    ];
    expect(pickDefaultMarinaId(list, null)).toBe(30);
  });

  it("falls back to first primary when nothing stored", async () => {
    const { pickDefaultMarinaId } = await import("./hostPortalSlice");
    const list = [
      marina({ id: 1, name: "Golden Gate", host_role: "primary" }),
      marina({ id: 30, name: "Marina Vallarta", host_role: "primary" }),
    ];
    expect(pickDefaultMarinaId(list, null)).toBe(1);
  });

  it("returns null for an empty list", async () => {
    const { pickDefaultMarinaId } = await import("./hostPortalSlice");
    expect(pickDefaultMarinaId([], 30)).toBeNull();
  });
});

describe("hostPortal marina selection", () => {
  beforeEach(() => {
    stubLocalStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("setSelectedPortalMarinaId persists to localStorage", async () => {
    const { default: hostPortalReducer, setSelectedPortalMarinaId } =
      await import("./hostPortalSlice");
    const store = configureStore({
      reducer: { hostPortal: hostPortalReducer },
    });
    store.dispatch(setSelectedPortalMarinaId(30));
    expect(store.getState().hostPortal.selectedMarinaId).toBe(30);
    expect(localStorage.getItem(SELECTED_MARINA_KEY)).toBe("30");
  });

  it("fetchHostPortalMarinas.fulfilled does not clobber a valid user selection", async () => {
    const {
      default: hostPortalReducer,
      setSelectedPortalMarinaId,
      fetchHostPortalMarinas,
    } = await import("./hostPortalSlice");
    const store = configureStore({
      reducer: {
        hostPortal: hostPortalReducer,
        hostAuth: () => ({ sessionToken: "tok" }),
      },
    });
    store.dispatch(setSelectedPortalMarinaId(30));

    const axios = await import("axios");
    vi.spyOn(axios.default, "get").mockResolvedValueOnce({
      data: {
        success: true,
        marinas: [
          marina({ id: 1, name: "Golden Gate", host_role: "primary" }),
          marina({ id: 30, name: "Marina Vallarta", host_role: "primary" }),
        ],
      },
    });

    await store.dispatch(fetchHostPortalMarinas());
    expect(store.getState().hostPortal.selectedMarinaId).toBe(30);
    expect(store.getState().hostPortal.marinas.map((m) => m.id)).toEqual([
      1, 30,
    ]);
  });

  it("normalizes string marina ids from the API", async () => {
    const { default: hostPortalReducer, fetchHostPortalMarinas } =
      await import("./hostPortalSlice");
    const store = configureStore({
      reducer: {
        hostPortal: hostPortalReducer,
        hostAuth: () => ({ sessionToken: "tok" }),
      },
    });

    const axios = await import("axios");
    vi.spyOn(axios.default, "get").mockResolvedValueOnce({
      data: {
        success: true,
        marinas: [
          {
            ...marina({ id: 30 as unknown as number, name: "Marina Vallarta" }),
            id: "30" as unknown as number,
          },
        ],
      },
    });

    await store.dispatch(fetchHostPortalMarinas());
    expect(store.getState().hostPortal.marinas[0]?.id).toBe(30);
    expect(store.getState().hostPortal.selectedMarinaId).toBe(30);
  });
});

describe("fetchDashboardStats stale response guard", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("ignores an older fulfilled response after a newer marina request", async () => {
    const { default: adminDashboardReducer, fetchDashboardStats } =
      await import("./adminDashboardSlice");
    const axios = await import("axios");
    let resolveFleet!: (value: unknown) => void;
    let resolveVallarta!: (value: unknown) => void;

    const fleetStats = {
      totalBookings: 99,
      totalRevenue: 99999,
      activeBookings: 9,
      totalMarinas: 5,
      totalSlips: 500,
      availableSlips: 400,
      occupancyRate: 20,
      pendingApprovalCount: 0,
      arrivalsToday: 0,
      departuresToday: 0,
      arrivalsThisWeek: 0,
      revenueThisMonth: 0,
      revenueLastMonth: 0,
      bookingsThisMonth: 0,
      pendingDocumentReviews: 0,
      openSupportTickets: 0,
      unreadNotifications: 0,
      totalClients: 0,
      actionItems: [],
      recentBookings: [],
      upcomingArrivals: [],
      bookingsByStatus: [],
      revenueByMonth: [],
      marinaSnapshots: [],
    } as HostDashboardStats;

    const vallartaStats = {
      ...fleetStats,
      totalBookings: 11,
      totalRevenue: 5957,
      totalSlips: 90,
      availableSlips: 90,
      occupancyRate: 0,
      activeBookings: 1,
    } as HostDashboardStats;

    vi.spyOn(axios.default, "get").mockImplementation((_url, config) => {
      const marinaId = (config as { params?: { marinaId?: number } })?.params
        ?.marinaId;
      if (marinaId === 30) {
        return new Promise((resolve) => {
          resolveVallarta = resolve;
        });
      }
      return new Promise((resolve) => {
        resolveFleet = resolve;
      });
    });

    const store = configureStore({
      reducer: {
        adminDashboard: adminDashboardReducer,
        hostAuth: () => ({ sessionToken: "tok" }),
      },
    });

    const fleetPromise = store.dispatch(fetchDashboardStats(null));
    const vallartaPromise = store.dispatch(fetchDashboardStats(30));

    resolveVallarta!({ data: vallartaStats });
    await vallartaPromise;

    resolveFleet!({ data: fleetStats });
    await fleetPromise;

    const state = store.getState().adminDashboard;
    expect(state.marinaId).toBe(30);
    expect(state.stats?.totalSlips).toBe(90);
    expect(state.stats?.totalBookings).toBe(11);
  });
});
