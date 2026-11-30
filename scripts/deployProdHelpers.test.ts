import { describe, expect, it } from "vitest";
import {
  appWouldShowForceModal,
  assertAppVersionWriteFlags,
  buildAppVersionUpdates,
  compareSemver,
  describesNewLockout,
  formatAppVersionRows,
  intentFromCliArgs,
  isValidAppVersion,
  parseDeployArgs,
  parsePlatforms,
  willForceLockUsers,
  type AppVersionRow,
} from "./deployProdHelpers";

const current: AppVersionRow[] = [
  {
    platform: "ios",
    min_version: "1.0.1",
    latest_version: "1.0.1",
    force_update: 1,
    update_message: null,
    store_url: "https://apps.apple.com/app/docknow",
  },
  {
    platform: "android",
    min_version: "1.0.0",
    latest_version: "1.0.0",
    force_update: 0,
    update_message: null,
    store_url: "https://play.google.com/store/apps/details?id=com.docknow.app",
  },
];

describe("live app force-update gate", () => {
  it("matches _layout.tsx: force_update AND installed < min_version", () => {
    // Current shipped JS version is expo.version 1.0.2
    expect(
      appWouldShowForceModal("1.0.2", { min_version: "1.0.1", force_update: 1 }),
    ).toBe(false);
    expect(
      appWouldShowForceModal("1.0.1", { min_version: "1.0.1", force_update: 1 }),
    ).toBe(false);
    expect(
      appWouldShowForceModal("1.0.0", { min_version: "1.0.1", force_update: 1 }),
    ).toBe(true);
  });

  it("never shows the modal when force_update is off, even if min_version is higher", () => {
    expect(
      appWouldShowForceModal("1.0.0", { min_version: "9.9.9", force_update: 0 }),
    ).toBe(false);
  });

  it("does not use latest_version to block (recording a new store version is safe)", () => {
    const afterLatestOnly = buildAppVersionUpdates(current, {
      latestVersion: "1.0.3",
      minVersion: null,
      forceUpdate: null,
      platforms: ["ios", "android"],
    });
    for (const row of afterLatestOnly) {
      expect(
        appWouldShowForceModal("1.0.2", {
          min_version: row.min_version,
          force_update: row.force_update,
        }),
      ).toBe(false);
    }
  });
});

describe("deploy prod helpers", () => {
  it("accepts dotted numeric versions only", () => {
    expect(isValidAppVersion("1.0.3")).toBe(true);
    expect(isValidAppVersion(" 1.0.3 ")).toBe(true);
    expect(isValidAppVersion("")).toBe(false);
    expect(isValidAppVersion("v1.0.3")).toBe(false);
  });

  it("compares semver the same way the mobile app does", () => {
    expect(compareSemver("1.0.1", "1.0.2")).toBe(-1);
    expect(compareSemver("1.0.2", "1.0.2")).toBe(0);
    expect(compareSemver("1.1.0", "1.0.9")).toBe(1);
    expect(compareSemver("1.0", "1.0.0")).toBe(0);
  });

  it("parses CLI flags without treating the app version as a Vercel arg", () => {
    const parsed = parseDeployArgs(
      [
        "--skip-checks",
        "--app-version",
        "1.0.3",
        "--min-version=1.0.2",
        "--force-update",
        "--yes-force-lockout",
        "--platforms",
        "ios",
        "--yes",
      ],
      {},
    );

    expect(parsed.skipChecks).toBe(true);
    expect(parsed.appVersion).toBe("1.0.3");
    expect(parsed.minVersion).toBe("1.0.2");
    expect(parsed.forceUpdate).toBe(true);
    expect(parsed.yesForceLockout).toBe(true);
    expect(parsed.platforms).toEqual(["ios"]);
    expect(parsed.vercelArgs).toEqual(["--yes"]);
  });

  it("honors SKIP_DEPLOY_CHECKS and --skip-app-version", () => {
    const parsed = parseDeployArgs(["--skip-app-version"], {
      SKIP_DEPLOY_CHECKS: "true",
    });
    expect(parsed.skipChecks).toBe(true);
    expect(parsed.skipAppVersion).toBe(true);
    expect(intentFromCliArgs(parsed)).toBeNull();
  });

  it("does not build an app version intent on a normal web/API deploy", () => {
    expect(intentFromCliArgs(parseDeployArgs([], {}))).toBeNull();
    expect(intentFromCliArgs(parseDeployArgs(["--yes"], {}))).toBeNull();
  });

  it("refuses --force-update without --min-version so a version bump cannot lock the app", () => {
    expect(() =>
      assertAppVersionWriteFlags(
        parseDeployArgs(["--app-version", "1.0.3", "--force-update"], {}),
      ),
    ).toThrow(/requires --min-version/);
  });

  it("refuses --min-version without an explicit force flag (iOS already has force_update=1)", () => {
    expect(() =>
      assertAppVersionWriteFlags(
        parseDeployArgs(["--app-version", "1.0.3", "--min-version", "1.0.3"], {}),
      ),
    ).toThrow(/silently lock/);
  });

  it("maps --no-force-update to an explicit false without changing min_version", () => {
    const parsed = parseDeployArgs(
      ["--app-version", "1.0.3", "--no-force-update"],
      {},
    );
    const intent = intentFromCliArgs(parsed);
    expect(intent?.forceUpdate).toBe(false);
    const updates = buildAppVersionUpdates(current, intent!);
    expect(updates.every((row) => row.force_update === 0)).toBe(true);
    expect(updates.find((row) => row.platform === "ios")?.min_version).toBe(
      "1.0.1",
    );
  });

  it("updates latest_version only when min/force are omitted", () => {
    const updates = buildAppVersionUpdates(current, {
      latestVersion: "1.0.3",
      minVersion: null,
      forceUpdate: null,
      platforms: ["ios", "android"],
    });

    expect(updates).toEqual([
      {
        platform: "ios",
        min_version: "1.0.1",
        latest_version: "1.0.3",
        force_update: 1,
      },
      {
        platform: "android",
        min_version: "1.0.0",
        latest_version: "1.0.3",
        force_update: 0,
      },
    ]);
  });

  it("can target one platform and enable a force lockout", () => {
    const updates = buildAppVersionUpdates(current, {
      latestVersion: "1.0.3",
      minVersion: "1.0.3",
      forceUpdate: true,
      platforms: parsePlatforms("ios"),
    });

    expect(updates).toHaveLength(1);
    expect(updates[0]).toEqual({
      platform: "ios",
      min_version: "1.0.3",
      latest_version: "1.0.3",
      force_update: 1,
    });
    expect(willForceLockUsers(updates[0])).toBe(true);
    expect(describesNewLockout(current, updates[0])).toBe(true);
    expect(
      appWouldShowForceModal("1.0.2", {
        min_version: updates[0].min_version,
        force_update: updates[0].force_update,
      }),
    ).toBe(true);
  });

  it("does not treat a latest-only bump as a new lockout", () => {
    const updates = buildAppVersionUpdates(current, {
      latestVersion: "1.0.3",
      minVersion: null,
      forceUpdate: null,
      platforms: ["ios"],
    });
    expect(willForceLockUsers(updates[0])).toBe(true);
    expect(describesNewLockout(current, updates[0])).toBe(false);
  });

  it("rejects unknown platforms and missing rows", () => {
    expect(() => parsePlatforms("web")).toThrow(/Invalid --platforms/);
    expect(() =>
      buildAppVersionUpdates(current, {
        latestVersion: "1.0.3",
        minVersion: null,
        forceUpdate: null,
        platforms: ["ios"],
      }),
    ).not.toThrow();
    expect(() =>
      buildAppVersionUpdates([], {
        latestVersion: "1.0.3",
        minVersion: null,
        forceUpdate: null,
        platforms: ["ios"],
      }),
    ).toThrow(/No app_versions rows/);
  });

  it("formats current rows for the deploy summary", () => {
    expect(formatAppVersionRows(current)).toContain("ios");
    expect(formatAppVersionRows(current)).toContain("force_update=YES");
    expect(formatAppVersionRows(current)).toContain("force_update=no");
  });
});
