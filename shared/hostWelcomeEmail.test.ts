import { describe, expect, it } from "vitest";
import {
  buildHostManagerWelcomeHtml,
  hostManagerWelcomeSubject,
} from "./hostWelcomeEmail";

describe("host manager welcome email", () => {
  it("personalizes the subject with the first name", () => {
    expect(
      hostManagerWelcomeSubject({
        fullName: "Raisa Medrano Zamudio",
        marinaName: "Marina El Cid Mazatlán",
      }),
    ).toBe("Bienvenida a DockNow, Raisa — Marina El Cid Mazatlán");
  });

  it("escapes HTML in names and includes the portal CTA", () => {
    const html = buildHostManagerWelcomeHtml({
      fullName: "Marcela <script>",
      marinaName: 'El Cid "Mazatlán"',
      portalUrl: "https://docknow.com/host/login",
      listingUrl: "https://docknow.com/discover/marina-el-cid-mazatlan",
    });
    expect(html).toContain("Hola Marcela");
    expect(html).not.toContain("<script>");
    expect(html).toContain("Abrir el portal de anfitrión");
    expect(html).toContain("https://docknow.com/host/login");
    expect(html).toContain("marina-el-cid-mazatlan");
  });

  it("omits the listing card when no listing URL is provided", () => {
    const html = buildHostManagerWelcomeHtml({
      fullName: "Geronimo Cevallos",
      marinaName: "Marina El Cid Mazatlán",
    });
    expect(html).not.toContain("en DockNow</a>");
  });

  it("uses the shared light layout and renders English on request", () => {
    const input = { fullName: "Raisa Medrano", marinaName: "Marina El Cid Mazatlán", lang: "en" as const };
    expect(hostManagerWelcomeSubject(input)).toBe("Welcome to DockNow, Raisa — Marina El Cid Mazatlán");
    const html = buildHostManagerWelcomeHtml(input);
    expect(html).toContain("logo-email.png");
    expect(html).toContain("Open the host portal");
    expect(html).toContain('lang="en"');
  });
});
