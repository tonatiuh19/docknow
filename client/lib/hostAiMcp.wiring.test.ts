import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * Lightweight contract checks for Host AI / MCP wiring without booting Express.
 * Full OAuth + Anthropic loops are covered by live smoke after deploy.
 */
describe("host AI / MCP wiring", () => {
  const api = readFileSync(join(process.cwd(), "api/index.ts"), "utf8");
  const mcpJson = JSON.parse(
    readFileSync(join(process.cwd(), ".cursor/mcp.json"), "utf8"),
  );

  it("exposes remote MCP URL for Cursor", () => {
    expect(mcpJson.mcpServers["docknow-host-ask"].url).toBe(
      "https://www.docknow.com/api/mcp",
    );
  });

  it("inlines Host AI mount and curated tools", () => {
    expect(api).toContain("function mountDockNowMcpRoutes");
    expect(api).toContain("function wireHostAiRoutes");
    expect(api).toContain('name: "list_marinas"');
    expect(api).toContain('name: "bookings_summary"');
    expect(api).toContain('name: "query_report"');
    expect(api).toContain('name: "set_booking_status"');
    expect(api).toContain('name: "send_email"');
    expect(api).toContain('confirm_phrase="CONFIRM"');
    expect(api).toContain('MCP_SCOPE = "host_ai.read"');
  });

  it("elevates platform MCP on primary≥N without a second endpoint", () => {
    expect(api).toContain("function hostHasPlatformMcpAccess");
    expect(api).toContain("function platformMcpMinPrimary");
    expect(api).toContain("PLATFORM_MCP_MIN_PRIMARY");
    expect(api).toContain('name: "platform_overview"');
    expect(api).toContain('name: "platform_query"');
    expect(api).toContain('name: "activate_marina"');
    expect(api).toContain('name: "update_support_ticket_status"');
    expect(api).toContain('name: "assign_host_to_marina"');
    expect(api).toContain('name: "set_host_marina_role"');
    expect(api).toContain('name: "notify_platform_team"');
    expect(api).toContain("alex@docknow.com");
    expect(api).toContain("host-ai:notify:");
    expect(api).toContain("const PLATFORM_QUERY_TABLES");
    expect(api).toContain("hostAiToolsForMode");
    expect(api).toContain("runOccupancyReport");
    expect(api).toContain("platform: !!options.platform");
    expect(api).not.toContain("/api/mcp/platform");
  });

  it("registers Ask + MCP routes", () => {
    expect(api).toContain('"/api/host/ai/status"');
    expect(api).toContain('"/api/host/ai/chat"');
    expect(api).toContain('"/api/mcp"');
    expect(api).toContain('"/api/mcp/oauth/approve"');
    expect(api).toContain('"/api/host/me/mcp-connections"');
  });

  it("mounts Ask AI as a global admin edge panel", () => {
    const layout = readFileSync(
      join(process.cwd(), "client/components/admin/AdminLayout.tsx"),
      "utf8",
    );
    const panel = readFileSync(
      join(process.cwd(), "client/components/admin/HostAskChatPanel.tsx"),
      "utf8",
    );
    const sidebar = readFileSync(
      join(process.cwd(), "client/components/admin/AdminSidebar.tsx"),
      "utf8",
    );
    const routes = readFileSync(
      join(process.cwd(), "client/AppRoutes.tsx"),
      "utf8",
    );
    expect(layout).toContain("HostAskChatPanel");
    expect(panel).toContain("openHostAsk");
    expect(panel).toContain("closeHostAsk");
    expect(panel).toContain("edgeTag");
    expect(panel).toContain("fetchMcpConnections");
    expect(panel).toContain("askAvailable");
    expect(panel).toContain("ADMIN_AI_ASK_API_KEY");
    expect(api).toContain("function hostAskAnthropicApiKey");
    expect(api).toContain("ADMIN_AI_ASK_API_KEY");
    expect(api).toContain("ANTHROPIC_API_KEY");
    expect(sidebar).not.toContain('href: "/admin/ask"');
    expect(routes).not.toContain("AiAsk");
    expect(routes).toContain('path="/admin/ask"');
    expect(routes).toContain('Navigate to="/admin/dashboard"');
    expect(panel).toContain("connectionsTitle");
    expect(panel).toContain("revokeMcpConnection");
  });

  it("gates consent platform + PII copy on host AI status", () => {
    const consent = readFileSync(
      join(process.cwd(), "client/pages/admin/McpConsent.tsx"),
      "utf8",
    );
    const en = readFileSync(
      join(process.cwd(), "client/i18n/locales/en/admin/mcp.ts"),
      "utf8",
    );
    const es = readFileSync(
      join(process.cwd(), "client/i18n/locales/es/admin/mcp.ts"),
      "utf8",
    );
    expect(consent).toContain("fetchHostAiStatus");
    expect(consent).toContain("platformElevated");
    expect(consent).toContain("permPlatformElevated");
    expect(consent).toContain("permPlatformPii");
    expect(consent).toContain("permNotify");
    expect(en).toContain("permPlatformPii:");
    expect(es).toContain("permPlatformPii:");
    expect(api).toContain("IFNULL(m.is_directory_only, 0) = 0");
  });
});
