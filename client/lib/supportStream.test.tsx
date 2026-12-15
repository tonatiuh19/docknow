import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createSseParser, supportContextFromPath } from "@/lib/supportStream";
import { parseSupportMarkdown, safeSupportHref, SupportMarkdown } from "@/components/support/SupportMarkdown";

describe("createSseParser", () => {
  it("parses whole frames and skips heartbeats", () => {
    const parse = createSseParser();
    const out = parse(`: ping\n\nevent: chat\ndata: {"id":"abc"}\n\nevent: delta\ndata: {"text":"Hi"}\n\n`);
    expect(out).toEqual([
      { event: "chat", data: { id: "abc" } },
      { event: "delta", data: { text: "Hi" } },
    ]);
  });

  it("keeps a frame split across chunks until it completes", () => {
    const parse = createSseParser();
    expect(parse(`event: delta\nda`)).toEqual([]);
    expect(parse(`ta: {"text":"¡Hola`)).toEqual([]);
    expect(parse(`!"}\n\nevent: done\r\ndata: {}\r\n\r\n`)).toEqual([
      { event: "delta", data: { text: "¡Hola!" } },
      { event: "done", data: {} },
    ]);
  });

  it("drops a malformed frame and keeps going", () => {
    const parse = createSseParser();
    expect(parse(`event: delta\ndata: {nope\n\nevent: done\ndata: {}\n\n`)).toEqual([{ event: "done", data: {} }]);
  });
});

describe("supportContextFromPath", () => {
  it("picks up the marina being viewed", () => {
    expect(supportContextFromPath("/discover/marina%20costa")).toEqual({
      path: "/discover/marina%20costa",
      marina_slug: "marina costa",
      booking_id: null,
    });
  });

  it("picks up the booking being viewed", () => {
    expect(supportContextFromPath("/reservations/501/conversation")).toMatchObject({ booking_id: 501, marina_slug: null });
  });

  it("caps the path length", () => {
    expect(supportContextFromPath(`/${"a".repeat(500)}`).path).toHaveLength(200);
  });
});

describe("parseSupportMarkdown", () => {
  it("splits paragraphs and lists", () => {
    expect(parseSupportMarkdown("## Hi\nthere\n\n- one\n- two\n1. first\n2) second")).toEqual([
      { type: "p", text: "Hi\nthere" },
      { type: "ul", items: ["one", "two"] },
      { type: "ol", items: ["first", "second"] },
    ]);
  });
});

describe("safeSupportHref", () => {
  it.each([
    ["/reservations", { internal: true, href: "/reservations" }],
    ["https://docknow.app/help", { internal: false, href: "https://docknow.app/help" }],
    ["mailto:help@docknow.app", { internal: false, href: "mailto:help@docknow.app" }],
  ])("allows %s", (href, expected) => {
    expect(safeSupportHref(href)).toEqual(expected);
  });

  it.each(["javascript:alert(1)", "//evil.example", "http://plain.example", "data:text/html,x"])("blocks %s", (href) => {
    expect(safeSupportHref(href)).toBeNull();
  });
});

describe("SupportMarkdown rendering", () => {
  const render = (text: string) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <SupportMarkdown text={text} />
      </MemoryRouter>,
    );

  it("never renders raw HTML from the model", () => {
    const html = render(`<img src=x onerror=alert(1)> **bold**`);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
    expect(html).toContain("<strong");
  });

  it("drops unsafe links but keeps their text", () => {
    const html = render(`[click](javascript:alert(1)) and [bookings](/reservations)`);
    expect(html).not.toContain("javascript:");
    expect(html).toContain("click");
    expect(html).toContain('href="/reservations"');
  });

  it("opens external links safely in a new tab", () => {
    const html = render(`[help](https://docknow.app/help)`);
    expect(html).toContain('target="_blank"');
    expect(html).toMatch(/rel="noopener noreferrer"|rel="noreferrer noopener"/);
  });
});
