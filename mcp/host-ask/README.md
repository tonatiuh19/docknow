# DockNow Host Ask / MCP

Remote MCP for Cursor and Claude Desktop, plus in-app **Ask AI** (right-edge admin chat panel) for hosts. MCP connections are managed inside that panel.

## Connect Cursor

`.cursor/mcp.json` already points at production:

```json
{
  "mcpServers": {
    "docknow-host-ask": {
      "url": "https://www.docknow.com/api/mcp"
    }
  }
}
```

1. Ensure `ADMIN_AI_ENABLED=1` and MCP env vars are set on Vercel
   (`PUBLIC_APP_URL`, plus OAuth and/or `ADMIN_AI_MCP_TOKEN` + `ADMIN_AI_MCP_HOST_ID`).
   Anthropic keys are **not** required for MCP — only for the in-app Ask panel.
2. Deploy.
3. Cursor → MCP → Connect → host login → Allow on `/admin/mcp-consent`.

Current production already has the MCP set (`ADMIN_AI_ENABLED`, `ADMIN_AI_MCP_*`,
`PUBLIC_APP_URL` / `APP_URL`). `ANTHROPIC_*` may also be present for Ask fallback;
removing them does not break MCP.

## Env

| Var | Purpose |
|-----|---------|
| `ADMIN_AI_ENABLED` | Kill switch (`1` / `true`) |
| `ADMIN_AI_ASK_API_KEY` | **Ask panel preferred** (Anthropic Messages API). Independent of MCP. |
| `ADMIN_AI_ASK_MODEL` | Ask model override (preferred). |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | **Legacy Ask fallback** (current production). Used when `ADMIN_AI_ASK_*` is unset so existing deploys keep working. |
| `ONBOARDING_REVIEW_HOST_ID` | Host id assigned as `manager` on new BecomeHost registrations so pending listings appear in Admin → Marinas (defaults to `ADMIN_AI_MCP_HOST_ID` or `1`) |
| `ADMIN_AI_MCP_TOKEN` | Legacy break-glass bearer for MCP (not Anthropic) |
| `ADMIN_AI_MCP_HOST_ID` | Host id for master token (fleet host `1`) |
| `PLATFORM_MCP_MIN_PRIMARY` | Min `marina_hosts.role=primary` count to unlock platform tools on `/api/mcp` (default `3`) |
| `PLATFORM_MCP_NOTIFY_EMAIL` | Recipient for `notify_platform_team` (default `alex@docknow.com`) |
| `CRON_SECRET` | Bearer / `x-cron-secret` for HostGator-triggered cron HTTP routes (`/api/cron/process-task-reminders`, marketing publish). See `docs/hostgator-cron.md` (not Vercel crons — Hobby plan). |
| `SLIP_IOT_WEBHOOK_SECRET` | Optional secret for `POST /api/host/marina-management/iot/webhook` (Slip Studio meters). See `docs/slip-iot-webhook.md`. |

## Tools

Read: `list_marinas`, `marina_snapshot`, `bookings_summary`, `list_bookings`, `list_reports`, `query_report`, `visitor_analytics`, `payments_summary`, `clients_summary`, `precheckout_backlog`, `dashboard_stats`, `fleet_overview`, `search_tasks`, `get_task`, `list_workflows`, `search_team_hosts`.

Writes (dry-run unless `confirm=true` + `confirm_phrase=CONFIRM`): `set_booking_status`, `block_slip_dates`, `unblock_slip_dates`, `send_email` (Resend; recipient via `booking_id`, scoped `user_id`, or `to_email` + `marina_id`), `create_task`, `update_task`, `transition_task`, `add_task_comment`, `attach_task_document`, `set_task_reminders`, `complete_task`, `convert_support_ticket_to_task`, `set_task_watchers`, `notify_platform_team` (fixed recipient alex@docknow.com).

All tools are scoped by `marina_hosts` for the acting host — unless **platform mode** is unlocked.

### Platform mode (same `/api/mcp`)

When the authenticated host is `primary` on ≥ `PLATFORM_MCP_MIN_PRIMARY` **bookable** marinas (default 3; `is_directory_only=1` listings are excluded):

- Existing tools gain cross-marina scope (and guest email/phone on `list_bookings` / support tools — confidential PII)
- Extra reads: `platform_overview`, `list_pending_marinas`, `list_support_tickets`, `get_support_ticket`, allowlisted `platform_query`
- Extra writes (CONFIRM-gated): `activate_marina`, `update_support_ticket_status`, `assign_host_to_marina`, `set_host_marina_role`
- All MCP hosts (not only elevated): `notify_platform_team` emails alex@docknow.com for bugs/feature suggestions (CONFIRM-gated; 5/hour)

`GET /api/host/ai/status` returns `platform`, `primary_marina_count`, and `platform_min_primary`.

### Live smoke (CI / local)

```bash
# Public OAuth discovery + unauthenticated /api/mcp (no secrets)
RUN_LIVE_MCP_SMOKE=1 npm run test:mcp-smoke

# Optional authenticated tool list (needs prod master token in env)
RUN_LIVE_MCP_SMOKE=1 \
  ADMIN_AI_MCP_TOKEN=… \
  ADMIN_AI_MCP_HOST_ID=1 \
  npm run test:mcp-smoke

# After platform-MCP is deployed, also require notify_platform_team in tools/list:
# REQUIRE_PLATFORM_MCP_TOOLS=1
```

GitHub Actions runs unit tests on every push/PR. The live smoke job runs only when repository variable `RUN_LIVE_MCP_SMOKE=1` is set (optional secrets for authenticated checks). Set `REQUIRE_PLATFORM_MCP_TOOLS=1` in the smoke job env after the platform MCP deploy lands.
