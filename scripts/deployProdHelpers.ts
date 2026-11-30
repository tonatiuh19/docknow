export type AppPlatform = "ios" | "android";

export type AppVersionRow = {
  platform: AppPlatform;
  min_version: string;
  latest_version: string;
  force_update: number;
  update_message: string | null;
  store_url: string | null;
};

export type AppVersionIntent = {
  latestVersion: string;
  minVersion: string | null;
  forceUpdate: boolean | null;
  platforms: AppPlatform[];
};

export type AppVersionUpdate = {
  platform: AppPlatform;
  min_version: string;
  latest_version: string;
  force_update: number;
};

export type ParsedDeployArgs = {
  skipChecks: boolean;
  skipAppVersion: boolean;
  appVersion: string | null;
  minVersion: string | null;
  forceUpdate: boolean | null;
  platforms: AppPlatform[] | null;
  yesForceLockout: boolean;
  vercelArgs: string[];
};

const VERSION_PATTERN = /^\d+(\.\d+){0,3}$/;
const KNOWN_PLATFORMS: AppPlatform[] = ["ios", "android"];

export function normalizeVersion(value: string): string {
  return value.trim();
}

export function isValidAppVersion(value: string): boolean {
  return VERSION_PATTERN.test(normalizeVersion(value));
}

/** Same semver compare as docknow_app/app/_layout.tsx `compareVersions`. */
export function compareSemver(a: string, b: string): number {
  const aParts = normalizeVersion(a).split(".").map(Number);
  const bParts = normalizeVersion(b).split(".").map(Number);
  const len = Math.max(aParts.length, bParts.length);
  for (let i = 0; i < len; i++) {
    const aVal = aParts[i] ?? 0;
    const bVal = bParts[i] ?? 0;
    if (aVal < bVal) return -1;
    if (aVal > bVal) return 1;
  }
  return 0;
}

/**
 * Mirrors the live app gate in `_layout.tsx`:
 * show the non-dismissible App Store modal only when force_update is on
 * AND installed expo.version is strictly below min_version.
 * latest_version is fetched by the app and never used for this decision.
 */
export function appWouldShowForceModal(
  installedVersion: string,
  info: { min_version: string; force_update: boolean | number },
): boolean {
  const forceOn = info.force_update === true || info.force_update === 1;
  if (!forceOn) {
    return false;
  }
  return compareSemver(installedVersion, info.min_version) < 0;
}

export function parsePlatforms(value: string): AppPlatform[] {
  const raw = value.trim().toLowerCase();
  if (!raw || raw === "both" || raw === "all") {
    return [...KNOWN_PLATFORMS];
  }

  const platforms = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (platforms.some((platform) => platform !== "ios" && platform !== "android")) {
    throw new Error(
      `Invalid --platforms value "${value}". Use ios, android, or both.`,
    );
  }

  return Array.from(new Set(platforms)) as AppPlatform[];
}

function takeFlagValue(
  args: string[],
  index: number,
  flag: string,
): { value: string; consumed: number } {
  const current = args[index];
  const prefix = `${flag}=`;
  if (current.startsWith(prefix)) {
    return { value: current.slice(prefix.length), consumed: 1 };
  }

  const next = args[index + 1];
  if (!next || next.startsWith("-")) {
    throw new Error(`${flag} requires a value.`);
  }

  return { value: next, consumed: 2 };
}

export function parseDeployArgs(
  argv: string[],
  env: NodeJS.ProcessEnv = process.env,
): ParsedDeployArgs {
  const skipChecksFromEnv =
    env.SKIP_DEPLOY_CHECKS === "1" || env.SKIP_DEPLOY_CHECKS === "true";

  let skipChecks = skipChecksFromEnv;
  let skipAppVersion = false;
  let appVersion: string | null = null;
  let minVersion: string | null = null;
  let forceUpdate: boolean | null = null;
  let platforms: AppPlatform[] | null = null;
  let yesForceLockout = false;
  const vercelArgs: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "--skip-checks") {
      skipChecks = true;
      continue;
    }
    if (arg === "--skip-app-version") {
      skipAppVersion = true;
      continue;
    }
    if (arg === "--yes-force-lockout") {
      yesForceLockout = true;
      continue;
    }
    if (arg === "--force-update") {
      forceUpdate = true;
      continue;
    }
    if (arg === "--no-force-update") {
      forceUpdate = false;
      continue;
    }
    if (arg === "--app-version" || arg.startsWith("--app-version=")) {
      const taken = takeFlagValue(argv, i, "--app-version");
      appVersion = normalizeVersion(taken.value);
      i += taken.consumed - 1;
      continue;
    }
    if (arg === "--min-version" || arg.startsWith("--min-version=")) {
      const taken = takeFlagValue(argv, i, "--min-version");
      minVersion = normalizeVersion(taken.value);
      i += taken.consumed - 1;
      continue;
    }
    if (arg === "--platforms" || arg.startsWith("--platforms=")) {
      const taken = takeFlagValue(argv, i, "--platforms");
      platforms = parsePlatforms(taken.value);
      i += taken.consumed - 1;
      continue;
    }

    vercelArgs.push(arg);
  }

  return {
    skipChecks,
    skipAppVersion,
    appVersion,
    minVersion,
    forceUpdate,
    platforms,
    yesForceLockout,
    vercelArgs,
  };
}

/**
 * New store versions must not block the live app.
 * The App Store modal is a separate, explicit lockout (`--force-update` + `--min-version`).
 */
export function assertAppVersionWriteFlags(args: ParsedDeployArgs): void {
  const wantsWrite =
    Boolean(args.appVersion) ||
    Boolean(args.minVersion) ||
    args.forceUpdate !== null;

  if (args.skipAppVersion && wantsWrite) {
    throw new Error("Use either --app-version / lockout flags or --skip-app-version, not both.");
  }

  if (!wantsWrite) {
    return;
  }

  if (!args.appVersion) {
    throw new Error(
      "--app-version is required to record a store version. Omit all version flags to leave app_versions unchanged.",
    );
  }

  if (args.forceUpdate === true && !args.minVersion) {
    throw new Error(
      "--force-update turns on the non-dismissible App Store modal and requires --min-version. Recording a new latest_version alone must not block the app.",
    );
  }

  if (args.minVersion && args.forceUpdate !== true && args.forceUpdate !== false) {
    throw new Error(
      "--min-version without --force-update/--no-force-update is refused: iOS already has force_update=1, so raising min_version would silently lock older installs. Pass --force-update if you intend to show the App Store modal, or omit --min-version to record latest_version only.",
    );
  }
}

export function intentFromCliArgs(args: ParsedDeployArgs): AppVersionIntent | null {
  assertAppVersionWriteFlags(args);
  if (args.skipAppVersion || !args.appVersion) {
    return null;
  }

  return {
    latestVersion: args.appVersion,
    minVersion: args.minVersion,
    forceUpdate: args.forceUpdate,
    platforms: args.platforms ?? [...KNOWN_PLATFORMS],
  };
}

export function buildAppVersionUpdates(
  current: AppVersionRow[],
  intent: AppVersionIntent,
): AppVersionUpdate[] {
  const latestVersion = normalizeVersion(intent.latestVersion);
  if (!isValidAppVersion(latestVersion)) {
    throw new Error(
      `Invalid app version "${intent.latestVersion}". Use a semver like 1.0.3.`,
    );
  }

  if (intent.minVersion && !isValidAppVersion(intent.minVersion)) {
    throw new Error(
      `Invalid min version "${intent.minVersion}". Use a semver like 1.0.2.`,
    );
  }

  const wanted = new Set(intent.platforms);
  const selected = current.filter((row) => wanted.has(row.platform));
  if (selected.length === 0) {
    throw new Error(
      `No app_versions rows found for platforms: ${intent.platforms.join(", ")}`,
    );
  }

  return selected.map((row) => {
    const minVersion = intent.minVersion
      ? normalizeVersion(intent.minVersion)
      : row.min_version;
    const forceUpdate =
      intent.forceUpdate === null ? row.force_update : intent.forceUpdate ? 1 : 0;

    return {
      platform: row.platform,
      min_version: minVersion,
      latest_version: latestVersion,
      force_update: forceUpdate,
    };
  });
}

export function willForceLockUsers(update: AppVersionUpdate): boolean {
  return update.force_update === 1;
}

/** True when this write newly enables force-update or raises min_version while force is on. */
export function describesNewLockout(
  current: AppVersionRow[],
  update: AppVersionUpdate,
): boolean {
  if (update.force_update !== 1) {
    return false;
  }

  const previous = current.find((row) => row.platform === update.platform);
  if (!previous) {
    return true;
  }

  const minRaised =
    compareSemver(update.min_version, previous.min_version) > 0;
  const forceNewlyOn = previous.force_update !== 1;
  return minRaised || forceNewlyOn;
}

export function formatAppVersionRows(rows: AppVersionRow[]): string {
  if (rows.length === 0) {
    return "  (no app_versions rows found)";
  }

  return rows
    .map((row) => {
      const force = row.force_update === 1 ? "YES" : "no";
      return `  ${row.platform.padEnd(8)} min=${row.min_version}  latest=${row.latest_version}  force_update=${force}`;
    })
    .join("\n");
}

export function formatAppVersionUpdates(updates: AppVersionUpdate[]): string {
  return updates
    .map((row) => {
      const force = row.force_update === 1 ? "YES" : "no";
      return `  ${row.platform.padEnd(8)} min=${row.min_version}  latest=${row.latest_version}  force_update=${force}`;
    })
    .join("\n");
}
