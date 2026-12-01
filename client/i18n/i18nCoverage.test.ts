/**
 * i18n guard rails:
 *  1. English and Spanish locale trees have exactly the same keys (no half-translated UI).
 *  2. Every literal t("…") key used in client code exists (no raw "site.foo.bar" on screen).
 *  3. Guest-facing pages/components don't hardcode English UI text (JSX text, placeholders,
 *     aria-labels, titles). Admin has its own namespace and is checked by the same rule.
 * Run: npx vitest --run client/i18n
 */
import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en/index";
import es from "@/i18n/locales/es/index";

type Tree = Record<string, unknown>;

function flatten(tree: Tree, prefix = "", out = new Set<string>()): Set<string> {
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v as Tree, key, out);
    else out.add(key);
  }
  return out;
}

/** i18next plural keys: "nights_one"/"nights_other" are referenced in code as "nights". */
const PLURAL = /_(zero|one|two|few|many|other)$/;
const base = (k: string) => k.replace(PLURAL, "");

const ROOT = path.resolve(__dirname, "..");
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (["i18n", "node_modules"].includes(e.name) || p.includes(`${path.sep}ui`)) continue;
      out.push(...sourceFiles(p));
    } else if (/\.(tsx|ts)$/.test(e.name) && !/\.(test|spec)\./.test(e.name)) out.push(p);
  }
  return out;
}

/** Keys that are deliberately "" (rendered via a computed key where no label is wanted). */
const INTENTIONALLY_EMPTY = new Set(["admin.ops.invoicing.sources.manual.pick"]);

const enKeys = flatten(en as Tree);
const esKeys = flatten(es as Tree);

describe("i18n coverage", () => {
  it("English and Spanish define exactly the same keys", () => {
    const missingEs = [...enKeys].filter((k) => !esKeys.has(k));
    const missingEn = [...esKeys].filter((k) => !enKeys.has(k));
    expect({ missingInSpanish: missingEs, missingInEnglish: missingEn }).toEqual({ missingInSpanish: [], missingInEnglish: [] });
  });

  it("no translation value is left empty", () => {
    const empty: string[] = [];
    const walk = (t: Tree, lang: string, prefix = "") => {
      for (const [k, v] of Object.entries(t)) {
        const key = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === "object") walk(v as Tree, lang, key);
        else if (typeof v === "string" && !v.trim() && !INTENTIONALLY_EMPTY.has(key)) empty.push(`${lang}:${key}`);
      }
    };
    walk(en as Tree, "en");
    walk(es as Tree, "es");
    expect(empty).toEqual([]);
  });

  it("every literal t(\"…\") key used in the client exists", () => {
    const known = new Set([...enKeys].map(base));
    const prefixes = new Set<string>();
    for (const k of enKeys) {
      const parts = k.split(".");
      for (let i = 1; i < parts.length; i++) prefixes.add(parts.slice(0, i).join("."));
    }
    const missing: string[] = [];
    const call = /\bt\(\s*["'`]([a-zA-Z0-9_.]+)["'`]/g;
    for (const file of sourceFiles(ROOT)) {
      const src = fs.readFileSync(file, "utf8");
      for (const m of src.matchAll(call)) {
        const key = m[1];
        if (key.endsWith(".")) continue; // dynamic suffix: t(`site.x.${id}`)
        if (!key.includes(".")) continue; // not a namespaced key (e.g. t("Back") from another lib)
        if (known.has(key) || known.has(base(key)) || prefixes.has(key)) continue;
        missing.push(`${path.relative(ROOT, file)}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("no page or component (guest site and host admin) hardcodes English UI text", () => {
    // (?<!=) skips TypeScript arrow types like "=> Promise<boolean>".
    // Text followed by a tag OR an interpolation ("Continue with {provider.label}").
    const text = /(?<![=-])>\s*([A-Z][a-z][A-Za-z ,.'!?&/()-]{3,})\s*[<{]/g;
    const attr = /\b(?:placeholder|title|aria-label|alt)="([A-Z][A-Za-z ,.'!?-]{3,})"/g;
    // Brand / product names and intentional literals.
    const allowed = /^(DockNow|Dock Now|Google|Google Maps|Stripe|Instagram|TikTok|App Store|Google Play|Starter|Professional|Enterprise|WiFi|Marina del Sol|OpenStreetMap|Authorization|MM-DD|English|Español)$/; // language names are shown in their own language in pickers
    const offenders: string[] = [];
    for (const file of sourceFiles(ROOT)) {
      if (!/[/\\](pages|components)[/\\]/.test(file)) continue;
      const src = fs.readFileSync(file, "utf8");
      for (const re of [text, attr]) {
        for (const m of src.matchAll(re)) {
          const s = m[1].trim();
          if (allowed.test(s)) continue;
          offenders.push(`${path.relative(ROOT, file)}: "${s}"`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
