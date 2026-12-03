import "dotenv/config";
import { Resend } from "resend";
import {
  buildHostManagerWelcomeHtml,
  buildHostManagerWelcomeText,
  hostManagerWelcomeSubject,
} from "../shared/hostWelcomeEmail";

const RECIPIENTS = [
  { email: "rmedrano@elcid.com.mx", fullName: "Raisa Medrano Zamudio" },
  { email: "mguerena@elcid.com.mx", fullName: "Marcela Guereña" },
  { email: "rreyes@elcid.com.mx", fullName: "Rocio Reyes" },
  { email: "gcevallos@elcid.com.mx", fullName: "Geronimo Cevallos" },
  { email: "alex@docknow.com", fullName: "Alex Gomez" },
] as const;

const marinaName = "Marina El Cid Mazatlán";
const portalUrl = "https://docknow.com/host/login";
const listingUrl = "https://docknow.com/discover/marina-el-cid-mazatlan";

async function main() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing");
  }

  const resend = new Resend(apiKey);
  const from = process.env.SMTP_FROM || "DockNow <no-reply@docknow.app>";

  const only = new Set(
    process.argv.slice(2).map((value) => value.trim().toLowerCase()).filter(Boolean),
  );
  const queue = only.size
    ? RECIPIENTS.filter((recipient) => only.has(recipient.email.toLowerCase()))
    : RECIPIENTS;

  if (queue.length === 0) {
    throw new Error("No matching recipients");
  }

  for (const recipient of queue) {
    const payload = {
      fullName: recipient.fullName,
      marinaName,
      portalUrl,
      listingUrl,
    };
    const { data, error } = await resend.emails.send({
      from,
      to: recipient.email,
      subject: hostManagerWelcomeSubject(payload),
      html: buildHostManagerWelcomeHtml(payload),
      text: buildHostManagerWelcomeText(payload),
    });
    if (error) {
      console.error(`Failed ${recipient.email}:`, error.message);
      continue;
    }
    console.log(`Sent ${recipient.email} id=${data?.id || "unknown"}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
