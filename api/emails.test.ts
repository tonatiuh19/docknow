/**
 * Every email DockNow sends (DN_EMAIL_CATALOG in api/index.ts) × EN/ES:
 * light layout, no emoji, no leaked "undefined"/"null", real translations.
 * Set EMAIL_PREVIEW_DIR=/some/dir to also write `${id}.${lang}.html` + index.json for review.
 */
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { fakeMysqlModule } from "./testHarness";

vi.mock("mysql2/promise", () => fakeMysqlModule());
vi.mock("resend", () => ({ Resend: class { emails = { send: vi.fn(async () => ({ id: "test" })) }; } }));

type Catalog = Array<{
  id: string;
  audience: "guest" | "host" | "claimant" | "team";
  trigger: string;
  render: (lang: "en" | "es") => { subject: string; html: string; text: string };
}>;

const LANGS = ["en", "es"] as const;
/** Emoji / pictographs, minus the typographic symbols we allow (© ® ™ → ·). */
const EMOJI = /(?![©®™→·])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}]/u;
const LEAKS = /\bundefined\b|\bnull\b|\bNaN\b|\[object Object\]/;

let catalog: Catalog = [];
beforeAll(async () => {
  const mod = (await import("./index")) as unknown as { __dnEmailCatalog: Catalog };
  catalog = mod.__dnEmailCatalog;
}, 60_000);

describe("email catalog", () => {
  it("lists every email with a unique id", () => {
    expect(catalog.length).toBeGreaterThanOrEqual(25);
    const ids = catalog.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const audience of ["guest", "host", "claimant", "team"]) {
      expect(catalog.some((e) => e.audience === audience)).toBe(true);
    }
  });

  it("renders every email in EN and ES with the shared layout, no emoji and no leaked values", () => {
    const failures: string[] = [];
    for (const entry of catalog) {
      const out = Object.fromEntries(LANGS.map((l) => [l, entry.render(l)])) as Record<"en" | "es", { subject: string; html: string; text: string }>;
      for (const lang of LANGS) {
        const { subject, html, text } = out[lang];
        const tag = `${entry.id}.${lang}`;
        if (!subject.trim()) failures.push(`${tag}: empty subject`);
        if (!html.trim()) failures.push(`${tag}: empty html`);
        if (!text.trim()) failures.push(`${tag}: empty text`);
        if (!html.includes("logo-email.png")) failures.push(`${tag}: missing logo-email.png`);
        if (!html.includes(`<html lang="${lang}">`)) failures.push(`${tag}: wrong html lang`);
        for (const [part, value] of [["subject", subject], ["html", html], ["text", text]] as const) {
          const m = EMOJI.exec(value);
          if (m) failures.push(`${tag}: emoji ${JSON.stringify(m[0])} in ${part}`);
        }
        const leak = LEAKS.exec(html) || LEAKS.exec(text) || LEAKS.exec(subject);
        if (leak) failures.push(`${tag}: leaked ${JSON.stringify(leak[0])}`);
      }
      if (out.en.html === out.es.html) failures.push(`${entry.id}: EN and ES html are identical`);
    }
    expect(failures).toEqual([]);
  });

  it("keeps the verification code first in code subjects", () => {
    const code = catalog.find((e) => e.id === "guest-verification-code")!;
    expect(code.render("en").subject).toBe("559269 is your DockNow verification code");
    expect(code.render("es").subject).toBe("559269 es tu código de verificación de DockNow");
  });

  it("escapes user values in trusted markup", () => {
    const entry = catalog.find((e) => e.id === "support-ticket-received")!;
    expect(entry.render("en").html).not.toMatch(/<script/i);
  });

  it("writes previews when EMAIL_PREVIEW_DIR is set", () => {
    const dir = process.env.EMAIL_PREVIEW_DIR;
    if (!dir) return;
    mkdirSync(dir, { recursive: true });
    const index: Array<{ id: string; audience: string; trigger: string; lang: string; subject: string; file: string }> = [];
    for (const entry of catalog) {
      for (const lang of LANGS) {
        const { subject, html } = entry.render(lang);
        const file = `${entry.id}.${lang}.html`;
        writeFileSync(join(dir, file), html);
        index.push({ id: entry.id, audience: entry.audience, trigger: entry.trigger, lang, subject, file });
      }
    }
    writeFileSync(join(dir, "index.json"), JSON.stringify(index, null, 2));
    expect(index.length).toBe(catalog.length * 2);
  });
});
