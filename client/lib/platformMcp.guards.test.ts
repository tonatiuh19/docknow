import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * Pure mirrors of platform MCP guardrails in api/index.ts.
 * Keep in sync when changing report neutralize / platform_query / notify.
 */
function platformQueryIdentOk(name: string): boolean {
  return /^[a-z][a-z0-9_]*$/i.test(name) && name.length <= 64;
}

function neutralizePlatformReportScope(
  fromSql: string,
  baseParams: unknown[],
  hostId: number,
  marinaId: number,
): { fromSql: string; baseParams: unknown[] } {
  let sql = fromSql;
  let params = [...baseParams];
  const existsRe =
    /EXISTS\s*\(\s*SELECT\s+1\s+FROM\s+marina_hosts\s+mh\b[\s\S]*?\)/gi;
  const beforeExists = sql;
  sql = sql.replace(existsRe, "(1=1)");
  if (
    beforeExists !== sql &&
    params.length >= 2 &&
    Number(params[0]) === Number(hostId) &&
    Number(params[1]) === Number(marinaId)
  ) {
    params = params.slice(2);
  }
  const joinRe =
    /\s*INNER JOIN marina_hosts mh ON mh\.marina_id = [^\n]+AND mh\.host_id = \?/gi;
  const beforeJoin = sql;
  sql = sql.replace(joinRe, "");
  if (
    beforeJoin !== sql &&
    params.length >= 1 &&
    Number(params[0]) === Number(hostId)
  ) {
    params = params.slice(1);
  }
  return { fromSql: sql, baseParams: params };
}

describe("platform MCP guardrails", () => {
  const api = readFileSync(join(process.cwd(), "api/index.ts"), "utf8");

  it("keeps notify_platform_team on all hosts (not platform-only)", () => {
    const hostToolsIdx = api.indexOf("const HOST_AI_TOOLS:");
    const platformToolsIdx = api.indexOf("const PLATFORM_AI_TOOLS:");
    expect(hostToolsIdx).toBeGreaterThan(-1);
    expect(platformToolsIdx).toBeGreaterThan(hostToolsIdx);
    const hostBlock = api.slice(hostToolsIdx, platformToolsIdx);
    const platformBlock = api.slice(
      platformToolsIdx,
      api.indexOf("function hostAiToolsForMode"),
    );
    expect(hostBlock).toContain('name: "notify_platform_team"');
    expect(platformBlock).not.toContain('name: "notify_platform_team"');
    expect(api).toContain("host-ai:notify:");
  });

  it("strips EXISTS marina_hosts auth + matching params", () => {
    const fromSql = `
      FROM support_tickets st
      WHERE EXISTS (
        SELECT 1 FROM marina_hosts mh
        WHERE mh.host_id = ? AND mh.marina_id = ?
      )
      AND st.id = ?
    `;
    const out = neutralizePlatformReportScope(fromSql, [42, 10, 99], 42, 10);
    expect(out.fromSql).toContain("(1=1)");
    expect(out.fromSql).not.toMatch(/marina_hosts/);
    expect(out.baseParams).toEqual([99]);
  });

  it("strips INNER JOIN marina_hosts + leading hostId param", () => {
    const fromSql = `
      FROM bookings b
      INNER JOIN marina_hosts mh ON mh.marina_id = b.marina_id AND mh.host_id = ?
      WHERE b.marina_id = ?
    `;
    const out = neutralizePlatformReportScope(fromSql, [7, 19], 7, 19);
    expect(out.fromSql).not.toMatch(/INNER JOIN marina_hosts/);
    expect(out.baseParams).toEqual([19]);
  });

  it("rejects unsafe platform_query identifiers", () => {
    expect(platformQueryIdentOk("email")).toBe(true);
    expect(platformQueryIdentOk("created_at")).toBe(true);
    expect(platformQueryIdentOk("1evil")).toBe(false);
    expect(platformQueryIdentOk("a;drop")).toBe(false);
    expect(platformQueryIdentOk("a b")).toBe(false);
    expect(platformQueryIdentOk("x".repeat(65))).toBe(false);
  });

  it("allowlists platform_query tables that exist in schema.sql", () => {
    const schema = readFileSync(
      join(process.cwd(), "database/schema.sql"),
      "utf8",
    );
    const tables = [
      "marinas",
      "bookings",
      "hosts",
      "users",
      "slips",
      "support_tickets",
      "marina_hosts",
      "visitor_page_views",
      "marina_client_profiles",
    ];
    for (const t of tables) {
      expect(api).toContain(`  ${t}: {`);
      expect(schema).toContain(`CREATE TABLE \`${t}\``);
    }
    expect(api).not.toMatch(/platform_query[\s\S]{0,400}"payments"/);
  });

  it("excludes directory-only marinas from platform elevation count", () => {
    expect(api).toContain("IFNULL(m.is_directory_only, 0) = 0");
    expect(api).toContain("directory-only listings do not count");
  });

  it("every PLATFORM_QUERY_TABLES column exists on that table in schema.sql", () => {
    const schema = readFileSync(
      join(process.cwd(), "database/schema.sql"),
      "utf8",
    );
    const start = api.indexOf("const PLATFORM_QUERY_TABLES:");
    const end = api.indexOf("function platformQueryIdentOk");
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const block = api.slice(start, end);

    function schemaColumns(table: string): Set<string> {
      const marker = `CREATE TABLE \`${table}\``;
      const i = schema.indexOf(marker);
      expect(i, `missing CREATE TABLE ${table}`).toBeGreaterThan(-1);
      const rest = schema.slice(i);
      const close = rest.indexOf(") ENGINE=");
      expect(close).toBeGreaterThan(-1);
      const body = rest.slice(0, close);
      const cols = new Set<string>();
      for (const m of body.matchAll(/^\s*`([a-zA-Z0-9_]+)`/gm)) {
        cols.add(m[1]);
      }
      return cols;
    }

    const tableBlocks = [
      ...block.matchAll(
        /^\s{2}([a-z_]+):\s*\{\s*\n\s*columns:\s*\[([\s\S]*?)\],/gm,
      ),
    ];
    expect(tableBlocks.length).toBeGreaterThanOrEqual(8);
    for (const m of tableBlocks) {
      const table = m[1];
      const colsRaw = m[2];
      const cols = [...colsRaw.matchAll(/"([a-zA-Z0-9_]+)"/g)].map((x) => x[1]);
      expect(cols.length, table).toBeGreaterThan(0);
      const schemaCols = schemaColumns(table);
      for (const c of cols) {
        expect(schemaCols.has(c), `${table}.${c} missing in schema.sql`).toBe(
          true,
        );
      }
    }
  });
});
