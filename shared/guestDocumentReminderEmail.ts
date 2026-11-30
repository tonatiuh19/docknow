/**
 * Test-only copy of the guest document reminder template.
 * Production send is inlined in api/index.ts — never import this file from the API.
 */
export type GuestDocumentReminderInput = {
  fullName: string;
  marinaName: string;
  bookingId: number;
  checkIn: string;
  checkOut: string;
  missingItems: Array<{ label: string; stepTitle?: string | null }>;
  arrivalUrl?: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function firstName(fullName: string): string {
  const token = fullName.trim().split(/\s+/)[0];
  return token || fullName;
}

export function guestDocumentReminderSubject(
  input: GuestDocumentReminderInput,
): string {
  return `Action needed — upload arrival documents for ${input.marinaName}`;
}

export function buildGuestDocumentReminderHtml(
  input: GuestDocumentReminderInput,
): string {
  const name = escapeHtml(firstName(input.fullName));
  const marina = escapeHtml(input.marinaName);
  const checkIn = escapeHtml(input.checkIn);
  const checkOut = escapeHtml(input.checkOut);
  const arrivalUrl = escapeHtml(
    input.arrivalUrl ||
      `https://docknow.com/reservations/${input.bookingId}/arrival`,
  );
  const year = new Date().getFullYear();
  const count = input.missingItems.length;

  const listHtml = input.missingItems
    .map((item) => {
      const label = escapeHtml(item.label);
      const step = item.stepTitle ? escapeHtml(item.stepTitle) : "Arrival documents";
      return `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #1e293b;">
          <div style="color:#f8fafc;font-size:14px;font-weight:600;">${label}</div>
          <div style="color:#64748b;font-size:12px;margin-top:2px;">${step}</div>
        </td>
      </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Upload your arrival documents</title>
</head>
<body style="margin:0;padding:0;background:#020617;font-family:Inter,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#020617;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#0f1729;border-radius:20px;overflow:hidden;border:1px solid rgba(14,165,233,0.18);">
          <tr>
            <td style="background:linear-gradient(135deg,#020617 0%,#0c4a6e 55%,#0369a1 100%);padding:44px 36px 36px;text-align:center;">
              <img src="https://docknow.com/images/logo.png" alt="DockNow" width="120" style="width:120px;height:auto;margin-bottom:18px;display:block;margin-left:auto;margin-right:auto;" />
              <div style="display:inline-block;background:rgba(251,191,36,0.15);border:1px solid rgba(251,191,36,0.45);color:#fcd34d;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:6px 14px;border-radius:999px;margin-bottom:14px;">Documents needed</div>
              <h1 style="margin:12px 0 8px;color:#ffffff;font-size:26px;line-height:1.25;font-weight:700;">Your marina is waiting on ${count} document${count === 1 ? "" : "s"}</h1>
              <p style="margin:0;color:#bae6fd;font-size:15px;">${marina} · Booking #${input.bookingId}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 36px 8px;">
              <p style="margin:0 0 8px;color:#f8fafc;font-size:22px;font-weight:700;">Hi ${name},</p>
              <p style="margin:0 0 20px;color:#94a3b8;font-size:15px;line-height:1.7;">
                You're almost ready to arrive at <strong style="color:#e2e8f0;">${marina}</strong>.
                Please upload the remaining items below so the harbor team can approve your stay
                (<strong style="color:#e2e8f0;">${checkIn}</strong> → <strong style="color:#e2e8f0;">${checkOut}</strong>).
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:#1d2839;border:1px solid #344156;border-radius:14px;padding:4px 18px;">
                ${listHtml}
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
                <tr>
                  <td align="center" style="background:linear-gradient(135deg,#0ea5e9 0%,#0284c7 100%);border-radius:14px;padding:16px 24px;">
                    <a href="${arrivalUrl}" style="display:inline-block;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;letter-spacing:0.2px;">Upload documents →</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 22px;color:#64748b;font-size:13px;text-align:center;">
                Secure upload · review in minutes · one link for your whole crew
              </p>
              <p style="margin:0 0 8px;color:#cbd5e1;font-size:13px;font-weight:700;">Español</p>
              <p style="margin:0 0 20px;color:#64748b;font-size:13px;line-height:1.65;">
                ${marina} necesita ${count} documento${count === 1 ? "" : "s"} más para tu llegada
                (${checkIn} – ${checkOut}). Sube los archivos desde el enlace de arriba.
              </p>
              <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.7;">
                Questions? <a href="mailto:support@docknow.app" style="color:#38bdf8;text-decoration:none;">support@docknow.app</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 36px 36px;border-top:1px solid #1d2839;text-align:center;">
              <p style="margin:0 0 4px;color:#0ea5e9;font-size:15px;font-weight:700;">DockNow</p>
              <p style="margin:0;color:#475569;font-size:12px;">Marinas, transients, and arrivals — one bridge.<br />© ${year} DockNow</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
