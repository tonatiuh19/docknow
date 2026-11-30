import { describe, expect, it } from "vitest";
import {
  automationDueDate,
  extractVariables,
  insertVariable,
  messagePreview,
  pickTemplateBody,
  renderConversationTemplate,
  variableQueryAt,
} from "./conversations";

describe("conversation templates", () => {
  it("fills known variables and reports unknown/missing", () => {
    const r = renderConversationTemplate("Hi {{guest_first_name}}, welcome to {{ marina_name }}! {{foo}} {{berth}}", {
      guest_first_name: "Ana",
      marina_name: "Topolobampo",
      berth: "",
    });
    expect(r.text).toBe("Hi Ana, welcome to Topolobampo! {{foo}} {{berth}}");
    expect(r.unknown).toEqual(["foo"]);
    expect(r.missing).toEqual(["berth"]);
  });
  it("extracts variables once", () => {
    expect(extractVariables("{{a}} {{b}} {{a}}")).toEqual(["a", "b"]);
  });
  it("autocomplete query + insert", () => {
    const text = "Hello {{gue";
    expect(variableQueryAt(text, text.length)).toEqual({ start: 6, query: "gue" });
    expect(variableQueryAt("Hello", 5)).toBeNull();
    expect(insertVariable(text, text.length, "guest_name")).toEqual({ text: "Hello {{guest_name}}", caret: 20 });
  });
  it("picks locale body with fallback", () => {
    expect(pickTemplateBody({ bodyEn: "Hi", bodyEs: "Hola" }, "es-MX")).toBe("Hola");
    expect(pickTemplateBody({ bodyEn: "Hi", bodyEs: " " }, "es")).toBe("Hi");
  });
  it("preview", () => {
    expect(messagePreview("  a\n b ", "text")).toBe("a b");
    expect(messagePreview("", "text", 2)).toBe("📎 2 attachments");
  });
  it("automation due dates", () => {
    const b = { checkIn: "2026-11-10", checkOut: "2026-11-15", confirmedOn: "2026-11-01" };
    expect(automationDueDate("before_check_in", 2, b)).toBe("2026-11-08");
    expect(automationDueDate("check_in_day", 0, b)).toBe("2026-11-10");
    expect(automationDueDate("after_check_out", 1, b)).toBe("2026-11-16");
    expect(automationDueDate("booking_confirmed", 0, b)).toBe("2026-11-01");
  });
});
