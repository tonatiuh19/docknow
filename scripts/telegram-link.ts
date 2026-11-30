/**
 * Links the deploy bot to your private chat (saves TELEGRAM_CHAT_ID in .env) and sends a test.
 * First send the deploy bot any message ("hi") in Telegram, then: npm run telegram:link
 */
import "dotenv/config";
import { notify, telegramReady } from "./deployAsk";

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is empty in .env");
  const me = (await (await fetch(`https://api.telegram.org/bot${token}/getMe`)).json()) as {
    ok: boolean;
    result?: { username: string; can_join_groups: boolean };
    description?: string;
  };
  if (!me.ok || !me.result) throw new Error(`Telegram rejected the token: ${me.description}`);
  console.log(`🤖 Deploy bot: @${me.result.username}${me.result.can_join_groups ? " (tip: /setjoingroups → Disable in BotFather)" : ""}`);
  if (!(await telegramReady())) return;
  await notify("✅ <b>DockNow deploy bot linked.</b> Deploy questions will come here (first answer wins: terminal or Telegram).");
  console.log("✅ Test message sent to your private chat.");
}

main().catch((e) => {
  console.error(`❌ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
