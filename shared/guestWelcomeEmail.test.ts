import { describe, expect, it } from "vitest";
import {
  buildGuestClientWelcomeHtml,
  guestClientWelcomeSubject,
} from "./guestWelcomeEmail";

describe("guest client welcome email", () => {
  it("personalizes the subject with the first name", () => {
    expect(
      guestClientWelcomeSubject({
        fullName: "Jack Sparrow",
        marinaName: "Marina El Cid Mazatlán",
      }),
    ).toBe("Welcome to DockNow, Jack — Marina El Cid Mazatlán");
  });

  it("escapes HTML and includes the login CTA", () => {
    const html = buildGuestClientWelcomeHtml({
      fullName: "Jack <script>",
      marinaName: 'El Cid "Mazatlán"',
      loginUrl: "https://docknow.com",
      listingUrl: "https://docknow.com/discover/marina-el-cid-mazatlan",
    });
    expect(html).toContain("Hello Jack");
    expect(html).not.toContain("<script>");
    expect(html).toContain("Open DockNow");
    expect(html).toContain("https://docknow.com");
    expect(html).toContain("marina-el-cid-mazatlan");
    expect(html).toContain("logo-email.png");
  });

  it("renders Spanish when asked", () => {
    const input = { fullName: "Jack Sparrow", marinaName: "Marina El Cid Mazatlán", lang: "es" as const };
    expect(guestClientWelcomeSubject(input)).toBe("Bienvenido a DockNow, Jack — Marina El Cid Mazatlán");
    expect(buildGuestClientWelcomeHtml(input)).toContain("Abrir DockNow");
  });

  it("omits the listing card when no listing URL is provided", () => {
    const html = buildGuestClientWelcomeHtml({
      fullName: "Leslie González",
      marinaName: "Marina El Cid Mazatlán",
    });
    expect(html).not.toContain("on DockNow</a>");
  });
});
