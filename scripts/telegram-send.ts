/**
 * Manual team announcement to the DockNow Telegram group.
 *
 *   npm run telegram:send -- "Maintenance tonight 22:00–23:00 CST"
 *   npm run telegram:send -- --title "Heads up" "New pricing goes live Monday"
 *   npm run telegram:send -- --silent "FYI: staging reset"     (no notification sound)
 *   npm run telegram:group-id                                   (find + save the group id)
 */
import "dotenv/config";
import { findGroups, groupConfigured, notifyGroup, rememberGroup, tgEscape } from "./telegramGroup";

async function main() {
  const args = process.argv.slice(2);

  if (args[0] === "--find-group") {
    const groups = await findGroups();
    if (!groups.length) {
      console.log(
        "No group seen yet. Add the alerts bot to your DockNow group, send any message there (e.g. /start@your_bot), then run this again.",
      );
      return;
    }
    groups.forEach((g) => console.log(`• ${g.title}: ${g.id}`));
    if (groups.length === 1 && rememberGroup(groups[0].id)) {
      console.log(`✅ Saved TELEGRAM_GROUP_CHAT_ID=${groups[0].id} to .env`);
      await notifyGroup("👋 <b>DockNow alerts</b> are connected to this group.");
    } else if (process.env.TELEGRAM_GROUP_CHAT_ID) {
      console.log(`ℹ️  .env already has TELEGRAM_GROUP_CHAT_ID=${process.env.TELEGRAM_GROUP_CHAT_ID}`);
    } else {
      console.log("Several groups found: copy the right id into TELEGRAM_GROUP_CHAT_ID in .env.");
    }
    return;
  }

  const silent = args.includes("--silent");
  let title = "";
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--silent") continue;
    if (args[i] === "--title") {
      title = args[++i] || "";
      continue;
    }
    rest.push(args[i]);
  }
  const text = rest.join(" ").trim();
  if (!text) throw new Error('Usage: npm run telegram:send -- [--title "Title"] [--silent] "Message"');
  if (!groupConfigured()) throw new Error("Set TELEGRAM_GROUP_BOT_TOKEN and TELEGRAM_GROUP_CHAT_ID in .env (npm run telegram:group-id).");

  const html = `📢 <b>${tgEscape(title || "DockNow team")}</b>\n${tgEscape(text)}`;
  if (!(await notifyGroup(html, { silent }))) throw new Error("Telegram did not accept the message.");
  console.log("✅ Sent to the DockNow Telegram group.");
}

main().catch((e) => {
  console.error(`❌ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
