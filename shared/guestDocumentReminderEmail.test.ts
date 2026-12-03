import { describe, expect, it } from "vitest";
import {
  buildGuestDocumentReminderHtml,
  guestDocumentReminderSubject,
} from "./guestDocumentReminderEmail";

describe("guestDocumentReminderEmail", () => {
  const input = {
    fullName: "Alex Gomez",
    marinaName: "Marina El Cid Mazatlán",
    bookingId: 42,
    checkIn: "Aug 23, 2026",
    checkOut: "Aug 27, 2026",
    missingItems: [
      { label: "Vessel flag", stepTitle: "Arrival documents (cabotage)" },
      { label: "Civil liability insurance", stepTitle: "Arrival documents" },
    ],
  };

  it("builds subject with marina name", () => {
    expect(guestDocumentReminderSubject(input)).toContain(
      "Marina El Cid Mazatlán",
    );
  });

  it("includes missing labels and CTA in HTML", () => {
    const html = buildGuestDocumentReminderHtml(input);
    expect(html).toContain("Vessel flag");
    expect(html).toContain("Civil liability insurance");
    expect(html).toContain("Upload documents");
    expect(html).toContain("/reservations/42/arrival");
    expect(html).toContain("Alex");
    expect(html).toContain("logo-email.png");
  });

  it("renders Spanish when asked", () => {
    const es = { ...input, lang: "es" as const };
    expect(guestDocumentReminderSubject(es)).toContain("sube tus documentos");
    expect(buildGuestDocumentReminderHtml(es)).toContain("Subir documentos");
  });
});
