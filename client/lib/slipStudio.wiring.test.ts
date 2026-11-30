import { describe, expect, it } from "vitest";
import {
  SLIP_OPS_FILL,
  SLIP_ALERT_RING,
} from "@/components/admin/SlipStudioLegend";
import type { SlipOccupancyStatus, SlipAlertSeverity } from "@shared/slipStudio";

describe("Slip Studio 2.0 ops colors", () => {
  it("defines fills for every occupancy status", () => {
    const statuses: SlipOccupancyStatus[] = [
      "available",
      "booked",
      "blocked",
      "inactive",
    ];
    for (const status of statuses) {
      expect(SLIP_OPS_FILL[status]).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("maps alert severities to ring colors", () => {
    const severities: SlipAlertSeverity[] = ["none", "warning", "danger"];
    expect(SLIP_ALERT_RING.none).toBeNull();
    expect(SLIP_ALERT_RING.warning).toBeTruthy();
    expect(SLIP_ALERT_RING.danger).toBeTruthy();
    for (const s of severities) {
      expect(s in SLIP_ALERT_RING).toBe(true);
    }
  });
});

describe("Slip Studio 2.0 wiring", () => {
  it("registers adminSlips slice and ops endpoint strings", async () => {
    const fs = await import("node:fs/promises");
    const slice = await fs.readFile(
      new URL("../store/slices/adminSlipsSlice.ts", import.meta.url),
      "utf8",
    );
    expect(slice).toContain("fetchSlipStudioOps");
    expect(slice).toContain("fetchSlipPlanner");
    expect(slice).toContain("/api/host/marina-management/slip-studio-ops");
    expect(slice).toContain("/api/host/marina-management/slip-planner");
    expect(slice).toContain("chargeMeterToBooking");
    expect(slice).toContain("addSlipMeterReading");
    expect(slice).toContain("fetchSlipLayout");
    expect(slice).toContain("saveSlipLayout");
    expect(slice).toContain("patchBookingBoatInsurance");
    expect(slice).toContain("createSlipAddon");
    expect(slice).toContain("updateSlipAddon");
    expect(slice).toContain("fetchSlipAddons");

    const store = await fs.readFile(
      new URL("../store/index.ts", import.meta.url),
      "utf8",
    );
    expect(store).toContain("adminSlips");

    const slipsPage = await fs.readFile(
      new URL("../pages/admin/Slips.tsx", import.meta.url),
      "utf8",
    );
    expect(slipsPage).not.toMatch(/import axios from ["']axios["']/);
    expect(slipsPage).toContain("fetchSlipLayout");
    expect(slipsPage).toContain("saveSlipLayout");
    expect(slipsPage).toContain("SlipStudioGeoMap");
    expect(slipsPage).toContain("SlipStudioPlanner");
    expect(slipsPage).toContain("AddBerthDialog");
    expect(slipsPage).toContain("SlipStudioChartLab");
    expect(slipsPage).toContain('studioView === "chart"');
    expect(slipsPage).toContain("openCreateEditor");
    expect(slipsPage).toContain("editorPanelOpen");
    expect(slipsPage).toContain("finderOpen");
    expect(slipsPage).toContain("createNewSlip");
    expect(slipsPage).toContain("AdminSidePanel");
    expect(slipsPage).toContain('xl:col-span-12');
    expect(slipsPage).toContain("setSlipStudioMode(\"live\")");
    expect(slipsPage).toContain("studioView === \"chart\"");
    expect(slipsPage).toContain("CircleHelp");
    expect(slipsPage).not.toContain("elCidHint");
    expect(slipsPage).toContain("pruneOrphanGeoFeatures");
    expect(slipsPage).toContain("pendingPlaceSlipId");
    expect(slipsPage).toContain("cancelled");
    expect(slipsPage).toContain("features: deepClone(geoFeatures)");
    expect(slipsPage).toContain("onUndo={undo}");
    expect(slipsPage).toContain('keydown');
    expect(slipsPage).toContain("undoRef.current");
  });

  it("registers layout + addon + insurance + IoT surface", async () => {
    const fs = await import("node:fs/promises");
    const api = await fs.readFile(
      new URL("../../api/index.ts", import.meta.url),
      "utf8",
    );
    expect(api).toContain("handleGetSlipStudioOps");
    expect(api).toContain("handleGetSlipPlanner");
    expect(api).toContain("/api/host/marina-management/slip-planner");
    expect(api).toContain("marina-topolobampo");
    expect(api).toContain("/marinas/topolobampo/cover.jpg");
    expect(api).toContain("handleManageHostDocks");
    expect(api).toContain("/api/host/marina-management/docks");
    expect(api).toContain("resolveSlipDockIdForMarina");
    expect(api).toContain("ER_DUP_ENTRY");
    expect(api).toContain("A dock with that name already exists");
    expect(api).toContain("dock_id = IF(?, NULL, COALESCE(?, dock_id))");
    expect(api).toContain("currency_code = COALESCE(?, currency_code)");
    expect(api).toContain("Invalid currency_code");
    expect(api).toContain("handleSlipIotWebhook");
    expect(api).toContain("handleHostPatchBoatInsurance");
    expect(api).toContain("handleCreateSlipAddon");
    expect(api).toContain("handleListSlipAddons");
    expect(api).toContain("/api/host/marina-management/iot/webhook");
    expect(api).toContain("SLIP_IOT_WEBHOOK_SECRET");

    const docs = await fs.readFile(
      new URL("../../docs/slip-iot-webhook.md", import.meta.url),
      "utf8",
    );
    expect(docs).toContain("SLIP_IOT_WEBHOOK_SECRET");

    const smoke = await fs.readFile(
      new URL("../../shared/hostApi.smoke.test.ts", import.meta.url),
      "utf8",
    );
    expect(smoke).toContain("slip-studio-ops");
    expect(smoke).toContain("slip-addons");
    expect(smoke).toContain("boat-insurance");
  });

  it("geo map supports body drag, floating toolbar, and undo wiring", async () => {
    const fs = await import("node:fs/promises");
    const geo = await fs.readFile(
      new URL("../components/admin/SlipStudioGeoMap.tsx", import.meta.url),
      "utf8",
    );
    expect(geo).toContain("translateRingByLngLat");
    expect(geo).toContain("SelectionToolbar");
    expect(geo).toContain("admin.slips.geo.moveHint");
    expect(geo).toContain("onUndo");
    expect(geo).toContain("cursor = \"move\"");
    expect(geo).toContain("LABEL_MODE_KEY");
    expect(geo).toContain("docknow-slip-tip");
    expect(geo).toContain("labelsAlways");
    expect(geo).toContain("EDIT_PANE");
    expect(geo).toContain("docknow-vertex-handle");
    expect(geo).toContain("suppressHover");
    expect(geo).toContain("h-[min(82vh,900px)]");
    expect(geo).toContain("focusMode");
    expect(geo).toContain("focusEnter");
    expect(geo).toContain("document.body.style.overflow");

    const shared = await fs.readFile(
      new URL("../../shared/slipLayoutGeo.ts", import.meta.url),
      "utf8",
    );
    expect(shared).toContain("export function translateRingByLngLat");
  });
});
