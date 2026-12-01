import "dotenv/config";

import { spawn } from "child_process";
import { createInterface } from "readline/promises";
import fs from "fs";
import os from "os";
import path from "path";
import mysql from "mysql2/promise";
import {
  type AppVersionIntent,
  type AppVersionRow,
  type AppVersionUpdate,
  buildAppVersionUpdates,
  describesNewLockout,
  formatAppVersionRows,
  formatAppVersionUpdates,
  intentFromCliArgs,
  parseDeployArgs,
} from "./deployProdHelpers";
import { checkApiIndexInline } from "./check-api-inline";
import { ask, notify, projectName } from "./deployAsk";
import { notifyGroup, tgEscape } from "./telegramGroup";
import { collectReleaseChanges, markSnapshotAnnounced, writeReleaseNotes } from "./releaseNotes";

/**
 * DockNow production deploy (Disrupting Labs deploy kit, see groundwork/docs/DEPLOY_KIT.md):
 * git safety → api inline → migrations applied → typecheck → tests → production env check → git re-check
 * → release version → vercel --prod (survives the CLI's "fetch failed") → optional app_versions write
 * (mobile, explicit flags only) → git tag → AI "what's new" to the team group.
 *
 * Telegram: questions + started / live / aborted + the announcement preview go to YOUR private deploy chat
 * (scripts/deployAsk.ts). The DockNow team group (scripts/telegramGroup.ts) gets ONE message per successful
 * release: "<version> is live" + what's new, after you approve, edit or skip the suggested summary.
 *
 * Flags: --allow-dirty, --release <x.y.z>, --skip-checks, --no-release-notes, plus the mobile
 * app_versions flags in scripts/deployProdHelpers.ts. Anything else is passed to `vercel --prod`.
 */

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function dbConfig() {
  return {
    host: requireEnv("DB_HOST"),
    port: Number(requireEnv("DB_PORT")),
    user: requireEnv("DB_USER"),
    password: requireEnv("DB_PASSWORD"),
    database: requireEnv("DB_NAME"),
    ssl:
      process.env.DB_SSL === "false" ? undefined : { minVersion: "TLSv1.2" as const },
    // TiDB Serverless drops idle sockets; never hold a conn across vercel --prod.
    enableKeepAlive: true,
    connectTimeout: 20_000,
  };
}

async function withDb<T>(fn: (conn: mysql.Connection) => Promise<T>): Promise<T> {
  // TiDB Serverless can drop the first connect after idle; retry transient errors (deploy kit).
  let conn: mysql.Connection | null = null;
  for (let attempt = 1; !conn; attempt++) {
    try {
      conn = await mysql.createConnection(dbConfig());
    } catch (e: any) {
      if (attempt >= 3 || !["ETIMEDOUT", "ECONNREFUSED", "ECONNRESET", "PROTOCOL_CONNECTION_LOST"].includes(String(e?.code))) throw e;
      console.log(`⏳ Database connection failed (${e.code}); retrying (${attempt}/2)...`);
      await new Promise((r) => setTimeout(r, attempt * 3000));
    }
  }
  try {
    return await fn(conn);
  } finally {
    await conn.end().catch(() => undefined);
  }
}

// ── Abort state ────────────────────────────────────────────────────────────────
// DockNow tests leave no fixtures in the shared DB, so there is nothing to purge on abort.

let testsRunning = false;
let interrupted = false;
/** Where the deploy is, for the abort message ("aborted during the tests"). */
let stage = "starting";

/** Aborts go to YOUR private deploy chat only (the team group only hears about successful releases). Never throws; ≤10s. */
async function notifyAbort(reason: string): Promise<void> {
  const text = `❌ <b>${tgEscape(projectName)} deploy aborted</b> (during ${tgEscape(stage)})\n${tgEscape(reason).slice(0, 600)}\nNothing new went live.`;
  await Promise.race([notify(text), new Promise((r) => setTimeout(r, 10_000))]);
}

/** Ctrl+C: tell the chats, then exit. A second Ctrl+C exits immediately. */
function installInterruptCleanup() {
  const onSignal = (signal: NodeJS.Signals) => {
    if (interrupted) process.exit(130);
    interrupted = true;
    console.log(`\n⛔ ${signal}: deploy aborted (Ctrl+C again to exit now).`);
    setTimeout(() => {
      void notifyAbort(`Stopped by hand (${signal === "SIGINT" ? "Ctrl+C" : signal}).`).finally(() => process.exit(130));
    }, testsRunning ? 1500 : 0);
  };
  process.on("SIGINT", onSignal);
  process.on("SIGTERM", onSignal);
}

async function runCommand(command: string, args: string[]) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      shell: false,
      env: process.env,
    });

    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      const why = code != null ? `exit code ${code}` : `signal ${signal ?? "unknown"} (killed, not a test failure)`;
      reject(new Error(`${command} ${args.join(" ")} failed with ${why}`));
    });
  });
}

// ── Vercel upload that survives the CLI's "fetch failed" ─────────────────────
// Node 22+/23 races IPv6 and IPv4 ("happy eyeballs") and on some Wi-Fi/VPN networks the Vercel CLI dies
// with "fetch failed" before uploading. Run every vercel command IPv4-first (same fix as deployAsk.ts).
const VERCEL_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  NODE_OPTIONS: [process.env.NODE_OPTIONS, "--dns-result-order=ipv4first", "--no-network-family-autoselection"].filter(Boolean).join(" "),
};

// `vercel --prod` uploads, then holds one connection open for the whole build to report Ready. On a
// flaky network that connection drops and the CLI exits with "fetch failed" even though Vercel keeps
// building and goes live. We read the deployment URL from the CLI output and follow it with `vercel inspect`.

/** The `*.vercel.app` deployment URL the CLI prints ("Production  https://…vercel.app"). */
function parseVercelDeploymentUrl(output: string): string | null {
  const urls = output.match(/https:\/\/[a-z0-9-]+\.vercel\.app/gi) || [];
  return urls.length ? urls[urls.length - 1] : null;
}

/** "● Ready" / "● Error" / "● Building" … from `vercel inspect`. null = couldn't tell. */
function parseVercelInspectStatus(output: string): "ready" | "error" | "building" | null {
  const m = output.match(/status\s+●?\s*(\w+)/i);
  if (!m) return null;
  const st = m[1].toLowerCase();
  if (st === "ready") return "ready";
  if (st === "error" || st === "canceled" || st === "cancelled") return "error";
  return "building";
}

/** Network-level failures of the Vercel CLI (not build errors). */
const VERCEL_NETWORK_ERROR = /fetch failed|ECONNRESET|ETIMEDOUT|ECONNREFUSED|EPIPE|UND_ERR|socket hang up|other side closed|network|getaddrinfo/i;

/** Full CLI output of every attempt, so a failure is never lost to terminal scrollback. */
const VERCEL_LOG = path.join(os.tmpdir(), "docknow-vercel-deploy.log");

async function runVercelOnce(extraArgs: string[], attempt: number): Promise<{ code: number | null; output: string }> {
  let output = "";
  const code = await new Promise<number | null>((resolve, reject) => {
    const child = spawn("npx", ["vercel", "--prod", ...extraArgs], { stdio: ["inherit", "pipe", "pipe"], shell: false, env: VERCEL_ENV });
    child.stdout.on("data", (d) => {
      output += String(d);
      process.stdout.write(d);
    });
    child.stderr.on("data", (d) => {
      output += String(d);
      process.stderr.write(d);
    });
    child.on("error", reject);
    child.on("exit", resolve);
  });
  fs.appendFileSync(VERCEL_LOG, `\n===== ${new Date().toISOString()} attempt ${attempt} exit ${code} =====\n${output}`);
  return { code, output };
}

/**
 * `vercel --prod` with two recoveries:
 *  1. It fails BEFORE a deployment exists (typically "fetch failed" on the create request right after the upload:
 *     Node's HTTP client reuses a connection the server already closed). Nothing was created, and files are
 *     content-addressed, so re-running is safe and near-instant: retry up to 3 attempts. This is why a manual
 *     second `deploy:prod` always worked.
 *  2. It fails AFTER the deployment was created: follow it with `vercel inspect` until Ready.
 */
async function vercelProdDeploy(extraArgs: string[]) {
  fs.writeFileSync(VERCEL_LOG, "");
  let code: number | null = null;
  let output = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    ({ code, output } = await runVercelOnce(extraArgs, attempt));
    if (code === 0) return;
    if (parseVercelDeploymentUrl(output)) break; // created: follow it below
    const network = VERCEL_NETWORK_ERROR.test(output);
    if (!network || attempt === 3) {
      const tail = output.trim().split("\n").slice(-6).join("\n");
      throw new Error(`npx vercel --prod failed with exit code ${code ?? "unknown"}${tail ? `:\n${tail}` : ""}\nFull output: ${VERCEL_LOG}`);
    }
    console.log(`\n🔁 Vercel CLI network error before the deployment was created (attempt ${attempt}/3). Nothing went live; retrying in ${attempt * 5}s...`);
    await new Promise((r) => setTimeout(r, attempt * 5000));
  }
  const url = parseVercelDeploymentUrl(output);
  if (!url || !VERCEL_NETWORK_ERROR.test(output)) {
    throw new Error(`npx vercel --prod failed with exit code ${code ?? "unknown"}. Full output: ${VERCEL_LOG}`);
  }
  console.log(`\n⏳ The Vercel CLI lost its connection, but the deployment was created. Following it: ${url}`);
  const deadline = Date.now() + 25 * 60_000;
  let misses = 0;
  while (Date.now() < deadline) {
    let st: ReturnType<typeof parseVercelInspectStatus> = null;
    try {
      st = parseVercelInspectStatus(await captureCommand("npx", ["vercel", "inspect", url]));
    } catch {
      st = null;
    }
    if (st === "ready") {
      console.log("✅ Vercel deployment is Ready and live.");
      return;
    }
    if (st === "error") throw new Error(`Vercel deployment failed: ${url} (open it on vercel.com for the build log)`);
    if (st === null && ++misses >= 10) throw new Error(`Couldn't read the Vercel deployment status 10 times in a row: ${url}`);
    if (st !== null) misses = 0;
    await new Promise((r) => setTimeout(r, 15_000));
  }
  throw new Error(`Vercel deployment still not Ready after 25 minutes: ${url}`);
}

async function captureCommand(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const env = command === "npx" && args[0] === "vercel" ? VERCEL_ENV : process.env;
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"], shell: false, env });
    let out = "";
    child.stdout.on("data", (d) => (out += String(d)));
    child.stderr.on("data", (d) => (out += String(d)));
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve(out) : reject(new Error(`${command} ${args.join(" ")} failed with exit code ${code ?? "unknown"}`)),
    );
  });
}

// ── Git: deploy only what is committed and pushed on main ────────────────────
// `vercel --prod` uploads the working tree, so what goes live must be exactly origin/main.
// `--allow-dirty` lets uncommitted files ship; main, up to date, pushed and no secrets still apply.

/** Never upload these, even if a .gitignore rule goes missing. */
const SECRET_FILE = /(^|\/)(\.env(?!\.example$)(\..*)?|.*\.(pem|key|p12|pfx)|id_rsa.*|.*credentials.*\.json)$/i;

const git = (args: string[]) => captureCommand("git", args).then((o) => o.trim());

const statusFiles = (porcelain: string) =>
  porcelain
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3).replace(/^.* -> /, ""));

/** On main, same commit as origin/main, nothing uncommitted (unless --allow-dirty), no secrets. */
async function assertGitReady(allowDirty: boolean): Promise<void> {
  const branch = await git(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (branch !== "main") throw new Error(`Deploys run from main only (you are on "${branch}"). Merge into main first.`);
  const files = statusFiles(await captureCommand("git", ["status", "--porcelain"]));
  const secrets = files.filter((f) => SECRET_FILE.test(f));
  if (secrets.length) throw new Error(`These look like secrets and must never be uploaded: ${secrets.join(", ")}. Add them to .gitignore first.`);
  if (files.length && !allowDirty) {
    const list = files.slice(0, 10).map((f) => `   ${f}`).join("\n");
    throw new Error(
      `${files.length} uncommitted change(s). Commit and push to main first (or pass --allow-dirty):\n${list}${files.length > 10 ? `\n   … and ${files.length - 10} more` : ""}`,
    );
  }
  if (files.length) console.log(`\n⚠️  --allow-dirty: ${files.length} uncommitted change(s) will ship without being committed.`);
  await runCommand("git", ["fetch", "--quiet", "origin", "main"]);
  const behind = Number(await git(["rev-list", "--count", "HEAD..origin/main"])) || 0;
  if (behind > 0) throw new Error(`main is ${behind} commit(s) behind origin/main. Pull first (git pull --rebase), then deploy.`);
  const ahead = Number(await git(["rev-list", "--count", "origin/main..HEAD"])) || 0;
  if (ahead > 0) throw new Error(`main has ${ahead} commit(s) not pushed to origin. Run git push origin main, then deploy.`);
}

/** Rule-based suggestion from the changed files: type + main areas, e.g. "feat: berth requests, api (+12 files)". */
function suggestCommitMessage(porcelain: string): string {
  const lines = porcelain.split("\n").filter(Boolean);
  const files = statusFiles(porcelain);
  const added = lines.filter((l) => l.startsWith("??") || l[0] === "A").map((l) => l.slice(3));
  const isDoc = (f: string) => /\.(md|mdc)$/.test(f);
  const isTest = (f: string) => /\.(test|spec)\.tsx?$/.test(f);
  const type = files.every(isDoc)
    ? "docs"
    : files.every((f) => isTest(f) || isDoc(f))
      ? "test"
      : added.some((f) => /^(client\/(pages|components)|database\/migrations)\//.test(f)) || files.includes("api/index.ts")
        ? "feat"
        : files.every((f) => /^(scripts|\.cursor|\.claude)\/|^package(-lock)?\.json$|\.config\.ts$/.test(f) || isDoc(f))
          ? "chore"
          : "fix";
  const area = (f: string) => {
    if (f.startsWith("client/i18n/")) return null;
    if (isTest(f) || isDoc(f)) return null;
    const m = f.match(/^client\/(?:pages|components)\/(?:admin\/(?:ops\/)?)?([^/.]+)/);
    if (m) return m[1].replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
    if (f.startsWith("database/")) return "database";
    if (f.startsWith("scripts/")) return "deploy scripts";
    if (f.startsWith("client/store/")) return "store";
    if (f === "api/index.ts" || f === "swagger.yaml") return "api";
    return f.split("/")[0].replace(/^\./, "");
  };
  const counts = new Map<string, number>();
  for (const f of files) {
    const a = area(f);
    if (a) counts.set(a, (counts.get(a) || 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a]) => a);
  const extra = files.length > 1 ? ` (+${files.length} files)` : "";
  return `${type}: ${top.length ? top.join(", ") : "update"}${extra}`;
}

/**
 * Before the checks: main must match origin/main. Uncommitted or unpushed work is asked about:
 * commit + push with the suggested or a custom message, wait while I handle it myself, or abort.
 */
async function resolveGit(allowDirty: boolean): Promise<void> {
  while (true) {
    const branch = await git(["rev-parse", "--abbrev-ref", "HEAD"]);
    if (branch !== "main") throw new Error(`Deploys run from main only (you are on "${branch}"). Merge into main first.`);
    await runCommand("git", ["fetch", "--quiet", "origin", "main"]);
    const behind = Number(await git(["rev-list", "--count", "HEAD..origin/main"])) || 0;
    if (behind > 0) throw new Error(`main is ${behind} commit(s) behind origin/main. Pull first (git pull --rebase), then deploy.`);
    const porcelain = await captureCommand("git", ["status", "--porcelain"]);
    const files = statusFiles(porcelain);
    const secrets = files.filter((f) => SECRET_FILE.test(f));
    if (secrets.length) throw new Error(`These look like secrets and must never be committed or uploaded: ${secrets.join(", ")}. Add them to .gitignore first.`);
    const dirty = files.length > 0 && !allowDirty;
    const ahead = Number(await git(["rev-list", "--count", "origin/main..HEAD"])) || 0;
    if (!dirty && !ahead) {
      if (files.length) console.log(`\n⚠️  --allow-dirty: ${files.length} uncommitted change(s) will ship without being committed.`);
      return;
    }

    const suggested = dirty ? suggestCommitMessage(porcelain) : "";
    const what = dirty
      ? `${files.length} uncommitted change(s)${ahead ? ` and ${ahead} unpushed commit(s)` : ""} on main`
      : `${ahead} commit(s) on main not pushed to origin`;
    console.log(`\n📝 ${what}.`);
    const a = await ask(`${what}. Deploys only ship what is on origin/main.`, [
      ...(dirty
        ? [
            { key: "suggested", label: `Commit + push: "${suggested}"` },
            { key: "custom", label: "Commit + push with my own message", text: "Commit message:" },
          ]
        : [{ key: "push", label: `Push ${ahead} commit(s) to origin/main` }]),
      { key: "manual", label: "I'll handle it in the terminal (wait for me)" },
      { key: "abort", label: "Abort the deploy" },
    ]);
    if (a.key === "abort") throw new Error("Deploy cancelled.");
    if (a.key === "manual") {
      await waitForCleanMain();
      continue;
    }
    if (dirty) {
      const message = a.key === "custom" && a.text ? a.text : suggested;
      await runCommand("git", ["add", "-A"]);
      await runCommand("git", ["commit", "--quiet", "-m", message]);
      console.log(`✅ Committed: ${message}`);
    }
    await runCommand("git", ["push", "origin", "main"]);
    console.log("✅ Pushed to origin/main.");
  }
}

/** "I'll handle it": re-check every 5s until main is clean and pushed (Enter re-checks now). */
async function waitForCleanMain(): Promise<void> {
  console.log("\n⏳ Waiting for you: commit and push to main in another terminal tab. Press Enter here to re-check now, or Ctrl+C to abort.");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const enter = () => rl.question("").then(() => undefined);
  try {
    let pending = enter();
    while (true) {
      const clean = !(await captureCommand("git", ["status", "--porcelain"])).trim();
      await runCommand("git", ["fetch", "--quiet", "origin", "main"]).catch(() => undefined);
      const ahead = Number(await git(["rev-list", "--count", "origin/main..HEAD"]).catch(() => "1")) || 0;
      if (clean && !ahead) {
        console.log("✅ main is clean and pushed. Continuing...");
        return;
      }
      const tick = await Promise.race([pending.then(() => "enter"), new Promise((r) => setTimeout(() => r("tick"), 5000))]);
      if (tick === "enter") pending = enter();
    }
  } finally {
    rl.close();
  }
}

// ── Release version (git tags; mobile app_versions are separate) ─────────────

const normalizeVersion = (v: string) => v.trim().replace(/^v/i, "");

const bump = (v: string, part: "patch" | "minor" | "major") => {
  const m = v.match(/^v?(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  const [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return part === "major" ? `${maj + 1}.0.0` : part === "minor" ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;
};

/** Newest release tag (v1.2.3) on this repo, or null before the first tagged release. */
async function latestReleaseTag(): Promise<string | null> {
  const tags = await git(["tag", "--list", "v*", "--sort=-v:refname"]).catch(() => "");
  return tags.split("\n").map((t) => t.trim()).find((t) => /^v\d+\.\d+\.\d+/.test(t)) || null;
}

async function promptForVersion(current: string | null): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    while (true) {
      const v = normalizeVersion(await rl.question(`   Release version${current ? ` (now ${current})` : ""}: `));
      if (/^\d+\.\d+\.\d+/.test(v)) return v;
      console.log("   Use semantic versioning, e.g. 1.4.0");
    }
  } finally {
    rl.close();
  }
}

/** Suggested patch / minor, a custom one, or typed by me in the terminal. */
async function chooseVersion(current: string | null): Promise<string> {
  const cur = current ? normalizeVersion(current) : "";
  console.log(`\n🏷️  Current release: ${cur || "none tagged yet"}`);
  const patch = cur ? bump(cur, "patch") : "1.0.0";
  const minor = cur ? bump(cur, "minor") : null;
  const a = await ask(`Release version (now ${cur || "none tagged yet"})`, [
    ...(patch ? [{ key: "patch", label: cur ? `${patch} (patch, suggested)` : `${patch} (first tagged release)` }] : []),
    ...(minor ? [{ key: "minor", label: `${minor} (minor)` }] : []),
    { key: "custom", label: "Custom version", text: "Version:" },
    { key: "manual", label: "I'll type it in the terminal (wait for me)" },
    { key: "abort", label: "Abort the deploy" },
  ]);
  if (a.key === "abort") throw new Error("Deploy cancelled.");
  if (a.key === "patch" && patch) return patch;
  if (a.key === "minor" && minor) return minor;
  if (a.key === "custom" && a.text) return normalizeVersion(a.text);
  return promptForVersion(cur || null);
}

/** After the deploy is live: tag the release. A failure only warns (the site is already up). */
async function tagRelease(version: string): Promise<void> {
  const tag = `v${normalizeVersion(version)}`;
  try {
    if (await git(["tag", "--list", tag])) {
      console.log(`ℹ️  Tag ${tag} already exists; not moving it.`);
      return;
    }
    await runCommand("git", ["tag", "-a", tag, "-m", `Production release ${version}`]);
    await runCommand("git", ["push", "origin", tag]);
    console.log(`✅ Tagged and pushed ${tag}.`);
  } catch (e) {
    console.warn(`⚠️  Deploy is live, but tagging failed (${e instanceof Error ? e.message : String(e)}). Run: git tag -a ${tag} -m "Production release ${version}" && git push origin ${tag}`);
  }
}

// ── Checks + mobile app_versions (unchanged behaviour) ───────────────────────

/**
 * API inline monolith gate + typecheck + vitest — must pass before prod.
 * Relative runtime imports from api/index.ts → ERR_MODULE_NOT_FOUND on Vercel.
 */
async function runPreDeployChecks() {
  console.log("\n🧪 Pre-deploy checks: api inline + typecheck + tests...\n");

  stage = "api inline check";
  const inline = checkApiIndexInline();
  console.log(inline.report);
  if (!inline.ok) {
    throw new Error(
      "api/index.ts has relative runtime imports — inline the logic before deploying to Vercel.",
    );
  }

  stage = "production database check";
  await checkProductionDatabase();

  stage = "migrations";
  await checkMigrationsApplied();

  stage = "typecheck";
  await runCommand("npm", ["run", "typecheck"]);
  console.log("\n✅ Typecheck passed.\n");

  stage = "tests";
  testsRunning = true;
  try {
    await runCommand("npm", ["test"]);
  } finally {
    testsRunning = false;
  }
  console.log("\n✅ Tests passed. Continuing to deploy...\n");

  stage = "production env check";
  await checkProductionEnv();
}

/**
 * Vercel Production must use the same database as .env (TiDB). Production pointed at a retired HostGator
 * MySQL for 105 days while every migration ran on TiDB (Nov 2026), and the migration check below only
 * looks at .env. DB_HOST / DB_NAME are stored non-sensitive on Vercel so they can be read back here.
 */
async function checkProductionDatabase() {
  const file = path.join(os.tmpdir(), `docknow-prod-env-${process.pid}-${Date.now()}`);
  try {
    await captureCommand("npx", ["vercel", "env", "pull", file, "--environment=production", "--yes"]);
    const remote = Object.fromEntries(
      fs
        .readFileSync(file, "utf8")
        .split("\n")
        .map((l) => /^([A-Z0-9_]+)=(.*)$/.exec(l.trim()))
        .filter((m): m is RegExpExecArray => !!m)
        .map((m) => [m[1], m[2].replace(/^"|"$/g, "")]),
    );
    const mismatches = ["DB_HOST", "DB_NAME"].filter((k) => (remote[k] || "") !== (process.env[k]?.trim() || ""));
    if (mismatches.length) {
      const shown = mismatches
        .map((k) => `   ${k}: Vercel Production = "${remote[k] || "(unreadable: stored as sensitive?)"}", .env = "${process.env[k]?.trim() || ""}"`)
        .join("\n");
      throw new Error(
        `Vercel Production uses a different database than .env:\n${shown}\nFix the Vercel env (npx vercel env add DB_HOST production --no-sensitive --force), then deploy again.`,
      );
    }
    if ((remote.DB_SSL || "").toLowerCase() !== "true") console.log("⚠️  Vercel Production DB_SSL is not \"true\": the database connection would be unencrypted.");
    console.log(`✅ Production database matches .env (${process.env.DB_NAME} @ ${process.env.DB_HOST}).\n`);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Vercel Production uses a different database")) throw e;
    throw new Error(`Could not verify Vercel Production's database (${e instanceof Error ? e.message : e}). Is this folder linked (npx vercel link)?`);
  } finally {
    fs.rmSync(file, { force: true });
  }
}

/**
 * The new code reads columns created by migrations: refuse to deploy while any file in
 * database/migrations is missing from schema_migrations (run `npm run db:migrate` first).
 */
async function checkMigrationsApplied() {
  const files = fs.readdirSync(path.join(process.cwd(), "database/migrations")).filter((f) => f.endsWith(".sql")).sort();
  const applied = await withDb(async (conn) => {
    const [rows] = await conn.query<mysql.RowDataPacket[]>("SELECT filename FROM schema_migrations");
    return new Set((rows as mysql.RowDataPacket[]).map((r) => String(r.filename)));
  });
  const pending = files.filter((f) => !applied.has(f));
  if (pending.length) {
    throw new Error(`Pending database migrations (production code needs them):\n  ${pending.join("\n  ")}\nRun: npm run db:migrate, then deploy again.`);
  }
  console.log(`✅ Database migrations up to date (${files.length}).\n`);
}

/**
 * Production env vars that features need at runtime but that nothing else catches before deploy
 * (a missing one only shows up as a 500/503 or a silent no-op in prod).
 */
const REQUIRED_PROD_ENV: Array<{ name: string; why: string; fix: string }> = [
  { name: "DB_HOST", why: "TiDB Cloud connection (every API call)", fix: "TiDB Cloud → Connect → copy host to Vercel Production" },
  { name: "DB_USER", why: "TiDB Cloud connection", fix: "TiDB Cloud → Connect → copy user to Vercel Production" },
  { name: "DB_PASSWORD", why: "TiDB Cloud connection", fix: "TiDB Cloud → Connect → reset/copy password to Vercel Production" },
  { name: "DB_NAME", why: "TiDB Cloud database name", fix: "Add DB_NAME to Vercel Production" },
  { name: "JWT_SECRET", why: "signing guest + host sessions (without it the code falls back to a public default string: anyone could forge a session)", fix: "Add a long random JWT_SECRET to Vercel Production" },
  { name: "RESEND_API_KEY", why: "login codes, booking emails and unread-message emails", fix: "Resend → API Keys → add to Vercel Production" },
  { name: "SMTP_FROM", why: "sender address for every email", fix: 'Add SMTP_FROM, e.g. "DockNow <bookings@docknow.com>"' },
  { name: "STRIPE_SECRET_KEY", why: "web checkout and payments", fix: "Stripe → Developers → API keys → add the secret key to Vercel Production" },
  { name: "VITE_STRIPE_PUBLISHABLE_KEY", why: "card fields in web checkout. Vite only exposes VITE_* to the browser: without it client/lib/stripe.ts falls back to a hardcoded TEST key", fix: "Add VITE_STRIPE_PUBLISHABLE_KEY (same value as STRIPE_PUBLISHABLE_KEY, matching the mode of STRIPE_SECRET_KEY) to Vercel Production" },
  { name: "VITE_CLERK_PUBLISHABLE_KEY", why: "Google sign-in button (needed at build time)", fix: "Clerk → API Keys → add the publishable key to Vercel Production" },
  { name: "CLERK_SECRET_KEY", why: "Google sign-in verification", fix: "Clerk → API Keys → add the secret key to Vercel Production" },
  { name: "CRON_SECRET", why: "protects /api/cron/* (conversations cron: scheduled/automated messages, booking cards, unread emails)", fix: "Add CRON_SECRET (long random string) and use it in the external scheduler" },
  { name: "VITE_CARTO_API_KEY", why: "map tiles (anonymous CARTO tiles are watermarked; without it maps use OpenStreetMap's volunteer servers and directory cards show a placeholder). Needed at build time", fix: "carto.com/basemaps/apikey → npx vercel env add VITE_CARTO_API_KEY production --no-sensitive" },
  { name: "ABLY_API_KEY", why: "real-time conversations (without it threads fall back to 5 s polling)", fix: "Ably → your app → API Keys → root key (publish + subscribe + presence) → add to Vercel Production" },
  { name: "TELEGRAM_GROUP_BOT_TOKEN", why: "team Telegram alerts (new marinas, hosts, support tickets, conversation reports)", fix: "Copy TELEGRAM_GROUP_BOT_TOKEN from .env to Vercel Production" },
  { name: "TELEGRAM_GROUP_CHAT_ID", why: "team Telegram alerts", fix: "Copy TELEGRAM_GROUP_CHAT_ID from .env to Vercel Production" },
];

/** Lists Production env names on Vercel; asks before deploying if a required one is missing. */
async function checkProductionEnv() {
  console.log("\n🔐 Checking Vercel production env vars...\n");
  let listing: string;
  try {
    listing = await captureCommand("npx", ["vercel", "env", "ls", "production"]);
  } catch (err) {
    console.log(`⚠️  Could not list Vercel env vars (${(err as Error).message}). Skipping env check (is this folder linked? run: npx vercel link).`);
    return;
  }
  const names = new Set(listing.split("\n").map((line) => line.trim().split(/\s+/)[0]).filter((n) => /^[A-Z][A-Z0-9_]*$/.test(n)));
  // No aliases: Vite only ships VITE_* to the browser, so STRIPE_PUBLISHABLE_KEY does not count.
  const missing = REQUIRED_PROD_ENV.filter((v) => !names.has(v.name));
  if (!missing.length) {
    console.log("✅ Required production env vars present.\n");
    return;
  }
  for (const v of missing) {
    console.log(`❌ Missing ${v.name} in Vercel Production — needed for ${v.why}.\n   Fix: ${v.fix}`);
  }
  const a = await ask(`Missing in Vercel Production: ${missing.map((v) => v.name).join(", ")}. Those features fail until added.`, [
    { key: "abort", label: "Abort the deploy" },
    { key: "deploy", label: "Deploy anyway" },
  ]);
  if (a.key !== "deploy") throw new Error(`Deploy cancelled: missing production env vars (${missing.map((v) => v.name).join(", ")}).`);
}

async function readAppVersions(): Promise<AppVersionRow[]> {
  return withDb(async (conn) => {
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT platform, min_version, latest_version, force_update, update_message, store_url
         FROM app_versions
        ORDER BY platform ASC`,
    );
    return rows as AppVersionRow[];
  });
}

async function writeAppVersions(updates: AppVersionUpdate[]): Promise<void> {
  await withDb(async (conn) => {
    for (const update of updates) {
      await conn.execute(
        `UPDATE app_versions
            SET latest_version = ?,
                min_version = ?,
                force_update = ?,
                updated_at = NOW()
          WHERE platform = ?`,
        [
          update.latest_version,
          update.min_version,
          update.force_update,
          update.platform,
        ],
      );
    }
  });
}

async function confirmForceLockout(): Promise<boolean> {
  const a = await ask(
    "This turns on the non-dismissible App Store modal for installs below min_version. Continue?",
    [
      { key: "no", label: "No, abort the deploy" },
      { key: "yes", label: "Yes, enable the lockout" },
    ],
  );
  return a.key === "yes";
}

async function main() {
  installInterruptCleanup();
  dbConfig();

  const cliArgs = process.argv.slice(2);
  // --allow-dirty: ship uncommitted files as they are; main, up to date with origin and no secrets still apply.
  const allowDirty = cliArgs.includes("--allow-dirty");
  // --no-release-notes: skip the AI "what's new" (the deploy still counts as announced).
  const silentReleaseNotes = cliArgs.includes("--no-release-notes");
  // --release <x.y.z>: skip the version question.
  const releaseIdx = cliArgs.indexOf("--release");
  const explicitRelease = releaseIdx >= 0 ? normalizeVersion(cliArgs[releaseIdx + 1] || "") : "";
  const parsed = parseDeployArgs(
    cliArgs.filter(
      (arg, i) => arg !== "--allow-dirty" && arg !== "--no-release-notes" && (releaseIdx < 0 || (i !== releaseIdx && i !== releaseIdx + 1)),
    ),
  );
  const pendingIntent: AppVersionIntent | null = intentFromCliArgs(parsed);

  stage = "git check";
  await resolveGit(allowDirty);
  const commit = (await git(["rev-parse", "--short", "HEAD"])).slice(0, 12);
  const started = `🧪 <b>${tgEscape(projectName)} deploy</b>: checks started on <code>${commit}</code>.`;
  await notify(started); // private chat only

  if (!parsed.skipChecks) {
    await runPreDeployChecks();
  } else {
    console.log(
      "\n⚠️  Skipping pre-deploy checks (--skip-checks / SKIP_DEPLOY_CHECKS).\n",
    );
  }

  // Again after the checks: nothing committed, pulled or edited meanwhile slips into the upload.
  stage = "git re-check after the tests";
  await assertGitReady(allowDirty);

  const previousTag = await latestReleaseTag();
  const release = explicitRelease
    ? explicitRelease
    : await (async () => {
        stage = "version question";
        return chooseVersion(previousTag);
      })();
  if (!/^\d+\.\d+\.\d+/.test(release)) throw new Error(`"${release}" is not a semantic version (e.g. 1.4.0).`);

  stage = "app_versions check";
  const current = await readAppVersions();
  console.log(
    "\n📱 Live GET /api/app/version (read-only unless you passed explicit flags):\n",
  );
  console.log(formatAppVersionRows(current));
  console.log(
    "\nThe DockNow app only shows the App Store modal when force_update=1 AND installed expo.version < min_version.",
  );
  console.log(
    "A new store/API version must not change min_version/force_update. latest_version is ignored by the app.\n",
  );

  if (pendingIntent) {
    const preview = buildAppVersionUpdates(current, pendingIntent);
    const lockout = preview.some((update) => describesNewLockout(current, update));
    console.log("Proposed app_versions write after a successful deploy:\n");
    console.log(formatAppVersionUpdates(preview));

    if (lockout) {
      console.log(
        "\n⚠️  This ENABLES the App Store lockout modal for older installs. It is not a normal version bump.",
      );
      if (!parsed.yesForceLockout) {
        if (!process.stdin.isTTY) {
          throw new Error(
            "Force-update lockout requires --yes-force-lockout in non-interactive shells.",
          );
        }
        stage = "lockout confirmation";
        const ok = await confirmForceLockout();
        if (!ok) {
          throw new Error("Force-update lockout was not confirmed. Deploy aborted.");
        }
      }
    } else {
      console.log(
        "\n➡️  latest_version only — the live app will not be blocked.",
      );
    }
  } else {
    console.log(
      "➡️  Leaving app_versions unchanged (normal web/API deploy).\n",
    );
  }

  console.log(`\n🚀 Starting Vercel production deploy for release ${release}...\n`);
  stage = "Vercel upload";
  await vercelProdDeploy(parsed.vercelArgs);
  stage = "after going live";

  let mobileNote = "";
  if (pendingIntent) {
    try {
      const latest = await readAppVersions();
      const updates = buildAppVersionUpdates(latest, pendingIntent);
      await writeAppVersions(updates);
      console.log("\n🎉 Production deploy succeeded. app_versions updated:\n");
      console.log(formatAppVersionUpdates(updates));
      mobileNote = `\n📱 Mobile app_versions updated.`;
    } catch (e) {
      // The site is already live: never report this as a failed deploy.
      console.warn(`\n⚠️  Deploy is LIVE, but writing app_versions failed (${e instanceof Error ? e.message : String(e)}). Re-run the same flags with --skip-checks once the DB is reachable.`);
      mobileNote = `\n⚠️ app_versions not updated (see terminal).`;
    }
  } else {
    console.log(
      "\n🎉 Production deploy succeeded. Mobile app_versions unchanged — no App Store modal was triggered.",
    );
  }

  await tagRelease(release);
  stage = "release notes";
  const live = `🎉 <b>${tgEscape(projectName)} ${tgEscape(release)} is live.</b>`;
  await notify(`${live}${mobileNote}`);
  const announcement = await announcementNotes(previousTag, silentReleaseNotes);
  stage = "team announcement review";
  await reviewAndPostAnnouncement(release, announcement);
}

/** Telegram HTML → readable terminal text. */
const htmlToPlain = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/**
 * The ONLY message the DockNow team group gets from a deploy: "<release> is live" + what's new.
 * The suggested summary is shown in the terminal and your private chat first: send it, replace it with
 * your own text, or don't post. Waits for an answer (the site is already live; nothing auto-posts).
 */
async function reviewAndPostAnnouncement(release: string, announcement: { notes: string; markAnnounced: () => void }) {
  const header = `🎉 <b>${tgEscape(projectName)} ${tgEscape(release)} is live</b>`;
  const suggested = announcement.notes ? `${header}\n\n<b>What's new</b>\n${announcement.notes}` : header;
  console.log("\n📣 Suggested message for the DockNow team group:\n");
  console.log(htmlToPlain(suggested).split("\n").map((l) => `   ${l}`).join("\n"));
  await notify(`📝 <b>Team announcement preview</b> (not sent yet)\n\n${suggested}`);
  const a = await ask("Post the release message above to the DockNow team group?", [
    { key: "send", label: "Send as is" },
    { key: "edit", label: "Edit: write my own summary (\\n or new lines for line breaks)", text: "What's new:" },
    { key: "skip", label: "Don't post to the team" },
  ]);
  if (a.key === "skip") {
    announcement.markAnnounced();
    console.log("🤫 Not posted to the team group (this release counts as announced).");
    return;
  }
  let message = suggested;
  if (a.key === "edit") {
    const lines = String(a.text || "")
      .replace(/\\n/g, "\n")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => tgEscape(/^[•\-*]\s/.test(l) ? `• ${l.replace(/^[•\-*]\s+/, "")}` : l));
    message = lines.length ? `${header}\n\n<b>What's new</b>\n${lines.join("\n")}` : header;
  }
  const sent = await notifyGroup(message);
  if (sent) {
    announcement.markAnnounced();
    console.log("📣 Posted to the DockNow team group.");
    await notify("📣 Posted to the team group.");
  } else {
    // Not marked as announced: the next deploy suggests these changes again.
    console.log("⚠️  The team message was not sent (see above). These changes will be suggested again next deploy.");
  }
}

/**
 * AI "What's new" (scripts/releaseNotes.ts) for the team group: only what changed since the last
 * announcement. Returns "" when silenced or nothing to say. Never throws (the site is already live).
 */
async function announcementNotes(previousTag: string | null, silent: boolean): Promise<{ notes: string; markAnnounced: () => void }> {
  const none = { notes: "", markAnnounced: () => undefined };
  try {
    const changes = collectReleaseChanges(previousTag);
    const markAnnounced = () => markSnapshotAnnounced(changes.snapshot);
    if (silent || !changes.hasBaseline) {
      // Counted as announced right away: nothing to summarize this time.
      markAnnounced();
      console.log(silent ? "🤫 --no-release-notes: no \"what's new\" suggested; this deploy counts as announced." : "ℹ️  Release notes baseline recorded. The next deploy announces only new changes.");
      return none;
    }
    // Marked as announced only once you send or skip the team message.
    return { notes: await writeReleaseNotes(changes), markAnnounced };
  } catch (e) {
    console.warn(`⚠️  Release notes skipped: ${e instanceof Error ? e.message : String(e)}`);
    return none;
  }
}

main().catch(async (error) => {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`\n❌ Deploy aborted: ${msg}`);
  // Ctrl+C: the signal handler owns the message and exit.
  if (interrupted) return;
  await notifyAbort(msg);
  process.exit(1);
});
