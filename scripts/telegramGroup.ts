/**
 * Team broadcasts to the DockNow Telegram group (deploys, manual announcements).
 *
 * Separate from scripts/deployAsk.ts on purpose: deploy *questions* (tap-to-answer buttons) stay in
 * your private chat with the deploy bot, because anyone in a group could tap "Abort". The group only
 * gets read-only messages, sent by the alerts bot.
 *
 * .env: TELEGRAM_GROUP_BOT_TOKEN (alerts bot from @BotFather) and TELEGRAM_GROUP_CHAT_ID (negative id;
 * `npm run telegram:group-id` finds and saves it). Without them every call is a silent no-op.
 */
import dns from "node:dns";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";

// Same network fix as deployAsk.ts: many networks have no IPv6 route to Telegram.
dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

const token = () => process.env.TELEGRAM_GROUP_BOT_TOKEN?.trim() || "";
const chat = () => process.env.TELEGRAM_GROUP_CHAT_ID?.trim() || "";

export const groupConfigured = () => Boolean(token() && chat());

export const tgEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function call<T = any>(method: string, body: Record<string, unknown>): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const j = (await r.json()) as { ok: boolean; result: T; description?: string };
  if (!j.ok) throw new Error(`Telegram ${method}: ${j.description || r.status}`);
  return j.result;
}

/** Posts an HTML message to the team group. Never throws; returns whether it was sent. */
export async function notifyGroup(html: string, opts: { silent?: boolean } = {}): Promise<boolean> {
  if (!groupConfigured()) return false;
  try {
    await call("sendMessage", {
      chat_id: chat(),
      text: html.slice(0, 4000),
      parse_mode: "HTML",
      disable_web_page_preview: true,
      disable_notification: Boolean(opts.silent),
    });
    return true;
  } catch (e) {
    console.log(`📣 Telegram group message not sent (${e instanceof Error ? e.message : e}).`);
    return false;
  }
}

/** Groups the bot has seen recently (after it was added and someone wrote in the group). */
export async function findGroups(): Promise<Array<{ id: string; title: string }>> {
  if (!token()) throw new Error("Set TELEGRAM_GROUP_BOT_TOKEN in .env first.");
  const updates = await call<any[]>("getUpdates", { timeout: 0 });
  const seen = new Map<string, string>();
  for (const u of updates) {
    const c = u.message?.chat || u.my_chat_member?.chat || u.channel_post?.chat;
    if (c && (c.type === "group" || c.type === "supergroup" || c.type === "channel")) seen.set(String(c.id), String(c.title || c.id));
  }
  return [...seen].map(([id, title]) => ({ id, title }));
}

/** Fills an empty TELEGRAM_GROUP_CHAT_ID= line in .env (or appends one); never overwrites a set value. */
export function rememberGroup(id: string): boolean {
  const file = path.resolve(process.cwd(), ".env");
  const cur = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  if (/^TELEGRAM_GROUP_CHAT_ID=[ \t]*\S/m.test(cur)) return false;
  if (/^TELEGRAM_GROUP_CHAT_ID=[ \t]*$/m.test(cur)) fs.writeFileSync(file, cur.replace(/^TELEGRAM_GROUP_CHAT_ID=[ \t]*$/m, `TELEGRAM_GROUP_CHAT_ID=${id}`));
  else fs.appendFileSync(file, `${cur.endsWith("\n") || !cur ? "" : "\n"}TELEGRAM_GROUP_CHAT_ID=${id}\n`);
  process.env.TELEGRAM_GROUP_CHAT_ID = id;
  return true;
}
