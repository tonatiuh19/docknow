export type HostManagerWelcomeInput = {
  fullName: string;
  marinaName: string;
  role?: string;
  portalUrl?: string;
  listingUrl?: string;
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

export function hostManagerWelcomeSubject(input: HostManagerWelcomeInput): string {
  return `Bienvenida a DockNow, ${firstName(input.fullName)} — ${input.marinaName}`;
}

export function buildHostManagerWelcomeHtml(
  input: HostManagerWelcomeInput,
): string {
  const name = escapeHtml(firstName(input.fullName));
  const marina = escapeHtml(input.marinaName);
  const portalUrl = escapeHtml(
    input.portalUrl || "https://docknow.com/host/login",
  );
  const listingUrl = input.listingUrl ? escapeHtml(input.listingUrl) : "";
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>DockNow Host Portal</title>
</head>
<body style="margin:0;padding:0;background:#020617;font-family:Inter,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#020617;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#0f1729;border-radius:20px;overflow:hidden;border:1px solid rgba(14,165,233,0.18);">
          <tr>
            <td style="background:linear-gradient(135deg,#020617 0%,#0c4a6e 55%,#0369a1 100%);padding:44px 36px 36px;text-align:center;">
              <img src="https://docknow.com/images/logo.png" alt="DockNow" width="120" style="width:120px;height:auto;margin-bottom:18px;display:block;margin-left:auto;margin-right:auto;" />
              <div style="display:inline-block;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;padding:6px 14px;border-radius:999px;margin-bottom:14px;">Portal de gerentes</div>
              <h1 style="margin:12px 0 8px;color:#ffffff;font-size:28px;line-height:1.25;font-weight:700;">${marina} ya está en DockNow</h1>
              <p style="margin:0;color:#bae6fd;font-size:15px;">Tu acceso de gerente está listo. Sin contraseña.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 36px 8px;">
              <p style="margin:0 0 8px;color:#f8fafc;font-size:22px;font-weight:700;">Hola ${name},</p>
              <p style="margin:0 0 20px;color:#94a3b8;font-size:15px;line-height:1.7;">
                Te dimos acceso de <strong style="color:#e2e8f0;">gerente</strong> para
                <strong style="color:#e2e8f0;">${marina}</strong>. Los transientes ya pueden descubrir
                la marina y reservar desde DockNow. Tú operas calendario, amarres y documentos de llegada
                desde el portal.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;">
                <tr>
                  <td align="center" style="background:linear-gradient(135deg,#0ea5e9 0%,#0284c7 100%);border-radius:14px;padding:16px 24px;">
                    <a href="${portalUrl}" style="display:inline-block;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;letter-spacing:0.2px;">Abrir el portal de anfitrión →</a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 22px;color:#64748b;font-size:13px;text-align:center;">
                Entra con <strong style="color:#cbd5e1;">tu correo de trabajo</strong>. Te enviamos un código de 6 dígitos. No hay contraseña que recordar.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="33%" valign="top" style="padding:0 6px 16px 0;">
                    <div style="background:#1d2839;border:1px solid #344156;border-radius:12px;padding:16px 12px;text-align:center;">
                      <div style="color:#38bdf8;font-size:11px;font-weight:800;letter-spacing:1px;margin-bottom:6px;">01</div>
                      <div style="color:#f1f5f9;font-size:13px;font-weight:700;">Reservas</div>
                      <div style="color:#64748b;font-size:12px;line-height:1.45;margin-top:4px;">Calendario, bloqueos y huéspedes</div>
                    </div>
                  </td>
                  <td width="33%" valign="top" style="padding:0 3px 16px;">
                    <div style="background:#1d2839;border:1px solid #344156;border-radius:12px;padding:16px 12px;text-align:center;">
                      <div style="color:#38bdf8;font-size:11px;font-weight:800;letter-spacing:1px;margin-bottom:6px;">02</div>
                      <div style="color:#f1f5f9;font-size:13px;font-weight:700;">Amarres</div>
                      <div style="color:#64748b;font-size:12px;line-height:1.45;margin-top:4px;">Disponibilidad y tarifas por slip</div>
                    </div>
                  </td>
                  <td width="33%" valign="top" style="padding:0 0 16px 6px;">
                    <div style="background:#1d2839;border:1px solid #344156;border-radius:12px;padding:16px 12px;text-align:center;">
                      <div style="color:#38bdf8;font-size:11px;font-weight:800;letter-spacing:1px;margin-bottom:6px;">03</div>
                      <div style="color:#f1f5f9;font-size:13px;font-weight:700;">Llegada</div>
                      <div style="color:#64748b;font-size:12px;line-height:1.45;margin-top:4px;">Cabotaje, FMM y archivos</div>
                    </div>
                  </td>
                </tr>
              </table>
              ${
                listingUrl
                  ? `<div style="background:rgba(14,165,233,0.08);border:1px solid rgba(14,165,233,0.2);border-radius:14px;padding:18px 20px;margin-bottom:24px;">
                <div style="color:#38bdf8;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:6px;">Listing público</div>
                <a href="${listingUrl}" style="color:#e0f2fe;font-size:15px;font-weight:700;text-decoration:none;">${marina} en DockNow</a>
              </div>`
                  : ""
              }
              <p style="margin:0 0 8px;color:#cbd5e1;font-size:13px;font-weight:700;">English</p>
              <p style="margin:0 0 20px;color:#64748b;font-size:13px;line-height:1.65;">
                You are a DockNow manager for ${marina}. Sign in at the host portal with this work email —
                we send a 6-digit code, no password. From there you can run bookings, slips, and arrival documents.
              </p>
              <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.7;">
                ¿Dudas? Escríbenos a
                <a href="mailto:support@docknow.app" style="color:#38bdf8;text-decoration:none;">support@docknow.app</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 36px 36px;border-top:1px solid #1d2839;text-align:center;">
              <p style="margin:0 0 4px;color:#0ea5e9;font-size:15px;font-weight:700;">DockNow</p>
              <p style="margin:0;color:#475569;font-size:12px;">Marinas, transientes y llegadas — en un solo puente.<br />© ${year} DockNow</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
