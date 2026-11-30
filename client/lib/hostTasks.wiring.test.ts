import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

/**
 * Lightweight contract checks for Marina Tasks / reminder cron / MCP tools.
 */
describe("host marina tasks wiring", () => {
  const api = readFileSync(join(process.cwd(), "api/index.ts"), "utf8");
  const slice = readFileSync(
    join(process.cwd(), "client/store/slices/hostTasksSlice.ts"),
    "utf8",
  );
  const vercel = JSON.parse(
    readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
  );
  const migrationPath = join(
    process.cwd(),
    "database/migrations/20260922_020000_marina_tasks_timezone_workflow_scope.sql",
  );

  it("wires host tasks routes and cron", () => {
    expect(api).toContain("function wireHostTasksRoutes");
    expect(api).toContain("wireHostTasksRoutes(expressApp)");
    expect(api).toContain('"/api/admin/tasks"');
    expect(api).toContain('"/api/admin/workflows"');
    expect(api).toContain('"/api/cron/process-task-reminders"');
    expect(api).toContain("function allocateMarinaTaskKey");
    expect(api).toContain("function processHostReminderJobs");
    expect(api).toContain("function scheduleDueRemindersForTask");
    expect(api).toContain("function fireTaskAssignedNotifications");
    expect(api).toContain("marina_task_reminder_overrides");
    expect(api).toContain("deferred_snooze");
    expect(api).toContain("task_escalated");
    expect(api).toContain("expectedVersion required");
    expect(api).toContain("marina_workflow_transitions");
    expect(api).toContain("fromStatusId");
    expect(api).toContain("toStatusId");
    expect(api).toContain("function parseWallTimeInTimeZone");
    expect(api).toContain("marinaTimezone");
  });

  it("registers task MCP tools with confirm gate", () => {
    expect(api).toContain('name: "search_tasks"');
    expect(api).toContain('name: "get_task"');
    expect(api).toContain('name: "list_workflows"');
    expect(api).toContain('name: "search_team_hosts"');
    expect(api).toContain('name: "create_task"');
    expect(api).toContain('name: "update_task"');
    expect(api).toContain('name: "transition_task"');
    expect(api).toContain('name: "complete_task"');
    expect(api).toContain('name: "convert_support_ticket_to_task"');
    expect(api).toContain('name: "set_task_watchers"');
    expect(api).toContain('"create_task"');
    expect(api).toContain('confirm_phrase="CONFIRM"');
  });

  it("update_task MCP fires assign notify and uses atomic version", () => {
    const updateIdx = api.indexOf('case "update_task"');
    const nextCase = api.indexOf('case "transition_task"', updateIdx);
    const block = api.slice(updateIdx, nextCase);
    expect(block).toContain("fireTaskAssignedNotifications");
    expect(block).toContain("WHERE id = ? AND version = ?");
    expect(block).toContain("scheduleDueRemindersForTask");
  });

  it("convert_support_ticket_to_task MCP matches REST parity", () => {
    const idx = api.indexOf('case "convert_support_ticket_to_task"');
    const nextCase = api.indexOf('case "set_task_watchers"', idx);
    const block = api.slice(idx, nextCase);
    expect(block).toContain('"support_ticket"');
    expect(block).not.toMatch(/source[\s\S]{0,40}"mcp"/);
    expect(block).toContain("support_ticket_attachments");
    expect(block).toContain("already_converted");
    expect(block).toContain("fireTaskAssignedNotifications");
    expect(block).toContain("scheduleDueRemindersForTask");
    expect(block).toContain("Ticket booking belongs to a different marina");
  });

  it("does not use Vercel crons (HostGator external trigger)", () => {
    expect(vercel.crons == null || vercel.crons.length === 0).toBe(true);
    expect(api).toContain('"/api/cron/process-task-reminders"');
    expect(existsSync(join(process.cwd(), "docs/hostgator-cron.md"))).toBe(
      true,
    );
  });

  it("has timezone / scope_key migration", () => {
    expect(existsSync(migrationPath)).toBe(true);
    const sql = readFileSync(migrationPath, "utf8");
    expect(sql).toContain("timezone");
    expect(sql).toContain("scope_key");
    expect(sql).toContain("uq_mw_scope_slug");
  });

  it("wires dependency and reminder-flow thunks", () => {
    expect(slice).toContain("addHostTaskDependency");
    expect(slice).toContain("/api/admin/tasks/${publicId}/dependencies");
    expect(slice).toContain("fetchHostReminderFlows");
    expect(slice).toContain("/api/admin/reminder-flows");
  });
});
