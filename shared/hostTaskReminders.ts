/** Pure reminder schedule helpers (mirrored by api/index.ts scheduler). */

export const DEFAULT_TASK_REMINDER_OFFSETS_MINUTES = [-1440, 0] as const;

/**
 * Interpret a wall-clock datetime string in an IANA time zone as a UTC Date.
 * - ISO with `Z` or numeric offset → absolute instant (timeZone ignored)
 * - Naive `YYYY-MM-DDTHH:mm[:ss]` → wall time in `timeZone`, returned as UTC Date
 *
 * due_at is stored in UTC after this conversion.
 */
export function parseWallTimeInTimeZone(
  isoLocal: string,
  timeZone: string,
): Date | null {
  const raw = String(isoLocal || "").trim();
  if (!raw) return null;

  // Absolute ISO with Z or ±HH:MM offset
  if (/[zZ]$/.test(raw) || /[+-]\d{2}:?\d{2}$/.test(raw)) {
    const abs = new Date(raw);
    return Number.isNaN(abs.getTime()) ? null : abs;
  }

  const m = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?/,
  );
  if (!m) return null;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4] || 0);
  const minute = Number(m[5] || 0);
  const second = Number(m[6] || 0);
  if (
    ![year, month, day, hour, minute, second].every((n) => Number.isFinite(n))
  ) {
    return null;
  }

  const tz = String(timeZone || "UTC").trim() || "UTC";

  const partsAsUtcMs = (instant: Date): number | null => {
    try {
      const dtf = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      });
      const parts = dtf.formatToParts(instant);
      const get = (type: string) => {
        const p = parts.find((x) => x.type === type);
        return p ? Number(p.value) : NaN;
      };
      const y = get("year");
      const mo = get("month");
      const d = get("day");
      const h = get("hour");
      const mi = get("minute");
      const s = get("second");
      if (![y, mo, d, h, mi, s].every((n) => Number.isFinite(n))) return null;
      return Date.UTC(y, mo - 1, d, h, mi, s);
    } catch {
      return null;
    }
  };

  // Iteratively correct: wall components as if UTC, then subtract zone offset.
  let utcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  for (let i = 0; i < 3; i++) {
    const asUtc = partsAsUtcMs(new Date(utcMs));
    if (asUtc == null) return null;
    const offset = asUtc - utcMs;
    utcMs = Date.UTC(year, month - 1, day, hour, minute, second) - offset;
  }

  const result = new Date(utcMs);
  if (Number.isNaN(result.getTime())) return null;

  // Validate round-trip wall components match (handles rare DST gaps lightly).
  const check = partsAsUtcMs(result);
  const want = Date.UTC(year, month - 1, day, hour, minute, second);
  if (check != null && check !== want) {
    // One more correction pass for DST fold/gap
    const offset = check - result.getTime();
    const adjusted = new Date(want - offset);
    return Number.isNaN(adjusted.getTime()) ? result : adjusted;
  }
  return result;
}

export type TaskReminderFirePlan = {
  offsetMinutes: number;
  fireAtIso: string;
  kind: string;
  flowEvent: "task_due_soon" | "task_overdue";
};

export function normalizeReminderOffsetsMinutes(
  raw: unknown,
  fallback: readonly number[] = DEFAULT_TASK_REMINDER_OFFSETS_MINUTES,
): number[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [...fallback];
  }
  const nums = [
    ...new Set(
      raw.map((n) => Number(n)).filter((n) => Number.isFinite(n)),
    ),
  ].sort((a, b) => a - b);
  return nums.length ? nums : [...fallback];
}

export function planTaskReminderFires(
  dueAt: Date | string,
  offsetsMinutes: number[],
): TaskReminderFirePlan[] {
  const due = dueAt instanceof Date ? dueAt : new Date(dueAt);
  if (Number.isNaN(due.getTime())) return [];
  return offsetsMinutes.map((offsetMinutes) => {
    const fireAt = new Date(due.getTime() + offsetMinutes * 60_000);
    return {
      offsetMinutes,
      fireAtIso: fireAt.toISOString(),
      kind: `offset_${offsetMinutes}`,
      flowEvent:
        offsetMinutes < 0
          ? ("task_due_soon" as const)
          : ("task_overdue" as const),
    };
  });
}

export function planTaskEscalationFire(
  dueAt: Date | string,
  escalateAfterOverdueMinutes: number | null | undefined,
): { fireAtIso: string; kind: string } | null {
  if (
    escalateAfterOverdueMinutes == null ||
    !Number.isFinite(escalateAfterOverdueMinutes) ||
    escalateAfterOverdueMinutes <= 0
  ) {
    return null;
  }
  const due = dueAt instanceof Date ? dueAt : new Date(dueAt);
  if (Number.isNaN(due.getTime())) return null;
  const fireAt = new Date(
    due.getTime() + escalateAfterOverdueMinutes * 60_000,
  );
  return {
    fireAtIso: fireAt.toISOString(),
    kind: `escalate_${escalateAfterOverdueMinutes}`,
  };
}
