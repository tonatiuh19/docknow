/**
 * "What's new" release notes for the DockNow Telegram team group, after a successful production deploy
 * (scripts/deploy-prod.ts). Ported from quicksanta/optimum-credit (Disrupting Labs deploy kit).
 *
 * Only what changed SINCE THE LAST ANNOUNCEMENT: each announcement records a snapshot commit of the
 * deployed working tree (committed + uncommitted + new files, built with a temporary index — the real
 * index/working tree are never touched), kept alive by the local ref refs/dn/release-notes. The next
 * deploy diffs snapshot → snapshot, so --allow-dirty work is announced exactly once.
 * Claude writes staff-facing notes from that diff. Never throws — Telegram/AI problems never fail a deploy.
 */
import { spawnSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { tgEscape } from "./telegramGroup";

export const RELEASE_NOTES_REF = "refs/dn/release-notes";

export type ReleaseChanges = {
  /** Snapshot commit of what is being deployed now. */
  snapshot: string;
  commits: string[];
  files: string[];
  /** Unified diff (meaningful files only, truncated). */
  diff: string;
  /** False when there was no previous snapshot (first run → baseline only). */
  hasBaseline: boolean;
};

function git(args: string[], env?: NodeJS.ProcessEnv): string {
  const r = spawnSync("git", args, { encoding: "utf8", env: env ? { ...process.env, ...env } : process.env, maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? String(r.stdout || "").trim() : "";
}

/** Commit object for the current working tree (incl. uncommitted + untracked, honoring .gitignore). */
export function snapshotWorkingTree(): string {
  const head = git(["rev-parse", "HEAD"]);
  const tmpIndex = path.join(os.tmpdir(), `dn-release-index-${process.pid}-${Date.now()}`);
  const env = { GIT_INDEX_FILE: tmpIndex };
  try {
    if (!head) return "";
    git(["read-tree", head], env);
    git(["add", "-A", "--", "."], env);
    const tree = git(["write-tree"], env);
    if (!tree) return head;
    return git(["commit-tree", tree, "-p", head, "-m", "release-notes snapshot"]) || head;
  } finally {
    fs.rmSync(tmpIndex, { force: true });
  }
}

const isCommit = (sha: string | null | undefined) => !!sha && git(["cat-file", "-t", sha]) === "commit";

/** Files that say something to staff (skip tests, lockfiles, migrations, docs, scripts, specs, images). */
export function meaningfulFiles(files: string[]): string[] {
  return [...new Set(files)]
    .filter((f) => !/(\.test\.|\.spec\.|package-lock|^database\/|\.mdc?$|^scripts\/|^\.(cursor|claude|github)\/|\.ya?ml$|\.(pdf|png|jpe?g|webp|heic|svg|ico)$)/i.test(f))
    .slice(0, 80);
}

const MAX_DIFF_CHARS = 60_000;

/** Base = the last announced snapshot (local ref), else the newest v* tag (first run after adopting this). */
export function collectReleaseChanges(previousTag: string | null): ReleaseChanges {
  const snapshot = snapshotWorkingTree();
  const ref = git(["rev-parse", "--verify", "-q", RELEASE_NOTES_REF]);
  const base = isCommit(ref) ? ref : isCommit(previousTag ? git(["rev-parse", `${previousTag}^{commit}`]) : "") ? git(["rev-parse", `${previousTag}^{commit}`]) : "";
  if (!snapshot || !base) return { snapshot, commits: [], files: [], diff: "", hasBaseline: false };
  const files = meaningfulFiles(git(["diff", "--name-only", base, snapshot]).split("\n").filter(Boolean));
  const commits = git(["log", "--no-merges", "--pretty=%s", `${base}..${snapshot}`])
    .split("\n")
    .filter((m) => m && m !== "release-notes snapshot")
    .slice(0, 40);
  let diff = files.length ? git(["diff", "--unified=1", "--no-color", base, snapshot, "--", ...files]) : "";
  if (diff.length > MAX_DIFF_CHARS) diff = diff.slice(0, MAX_DIFF_CHARS) + "\n…(diff truncated)";
  return { snapshot, commits, files, diff, hasBaseline: true };
}

/** Remember what was announced (local ref keeps the snapshot from git gc). */
export function markSnapshotAnnounced(snapshot: string): void {
  if (snapshot) git(["update-ref", RELEASE_NOTES_REF, snapshot]);
}

/** Keep only bullet lines; drop titles, dates and separators the model may add. */
export function sanitizeReleaseNotes(text: string): string {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((t) => /^[•\-*]\s/.test(t))
    .map((t) => `• ${t.replace(/^[•\-*]\s+/, "")}`)
    .join("\n")
    .trim();
}

/** Plain bullets → Telegram HTML. "Area: text" gets a bold area; **x** becomes bold; everything else escaped. */
export function bulletsToTelegramHtml(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      const body = line.replace(/^•\s*/, "").replace(/\*\*/g, "");
      const m = /^([^:]{2,40}):\s+(.+)$/.exec(body);
      return m ? `• <b>${tgEscape(m[1])}</b>: ${tgEscape(m[2])}` : `• ${tgEscape(body)}`;
    })
    .join("\n");
}

export function fallbackReleaseNotes(c: Pick<ReleaseChanges, "commits">): string {
  if (!c.commits.length) return "• Behind-the-scenes improvements and fixes.";
  const shown = c.commits.slice(0, 12).map((s) => `• ${tgEscape(s)}`).join("\n");
  return `${shown}${c.commits.length > 12 ? `\n… and ${c.commits.length - 12} more` : ""}`;
}

const SYSTEM = `You write short "What's new" release notes for the DockNow team after a production deploy. DockNow is a marina booking marketplace: guests discover and book berths, dry stack and services; marina hosts run their marina from an admin (bookings, calendar, conversations with guests, operations, invoicing, hospitality/POS, payments); DockNow staff run the platform.
You receive ONLY the code diff since the previous announcement. Describe ONLY what this diff changes, never features that merely appear in surrounding context lines or earlier releases.
Audience: the DockNow team (non-technical too). English only.
Rules: 1–8 bullets, each starting with "• " then a short area name, a colon, and a plain-language benefit or fix (e.g. "• Conversations: hosts can now block a guest from messaging their marina"). No file names, code, commit hashes, jargon, guest or marina names, or personal data. No em dashes. Bug fixes guests or hosts would notice ARE news. Skip invisible refactors, tests and tooling. If nothing user-visible changed, write exactly: "• Behind-the-scenes improvements and fixes." Output only the bullets.`;

/** Telegram HTML bullets (no header). Falls back to commit subjects without ANTHROPIC_API_KEY or on any error. */
export async function writeReleaseNotes(c: ReleaseChanges): Promise<string> {
  if (!c.diff && !c.commits.length) return "• Behind-the-scenes improvements and fixes.";
  const apiKey = String(process.env.ANTHROPIC_API_KEY || "").trim();
  if (!apiKey) return fallbackReleaseNotes(c);
  const input = [`Commit messages:\n${c.commits.join("\n") || "(none)"}`, `Diff since last announcement:\n${c.diff || "(none)"}`].join("\n\n");
  try {
    const resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: String(process.env.ANTHROPIC_RELEASE_NOTES_MODEL || "").trim() || "claude-sonnet-5-5",
        max_tokens: 800,
        system: SYSTEM,
        messages: [{ role: "user", content: input }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!resp.ok) throw new Error(`Anthropic ${resp.status}`);
    const data: any = await resp.json();
    const text = sanitizeReleaseNotes((data?.content || []).filter((x: any) => x?.type === "text").map((x: any) => x.text).join(""));
    return text ? bulletsToTelegramHtml(text) : fallbackReleaseNotes(c);
  } catch (e) {
    console.warn(`⚠️  Release notes AI skipped: ${e instanceof Error ? e.message : String(e)}`);
    return fallbackReleaseNotes(c);
  }
}
