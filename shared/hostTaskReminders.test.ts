import { describe, expect, it } from "vitest";
import {
  normalizeReminderOffsetsMinutes,
  planTaskEscalationFire,
  planTaskReminderFires,
  parseWallTimeInTimeZone,
  DEFAULT_TASK_REMINDER_OFFSETS_MINUTES,
} from "@shared/hostTaskReminders";

describe("hostTaskReminders", () => {
  it("defaults offsets when override missing/empty", () => {
    expect(normalizeReminderOffsetsMinutes(null)).toEqual([
      ...DEFAULT_TASK_REMINDER_OFFSETS_MINUTES,
    ]);
    expect(normalizeReminderOffsetsMinutes([])).toEqual([-1440, 0]);
  });

  it("dedupes and sorts custom offsets", () => {
    expect(normalizeReminderOffsetsMinutes([0, -1440, -10080, -1440, 1440])).toEqual([
      -10080, -1440, 0, 1440,
    ]);
  });

  it("plans fire times relative to due", () => {
    const due = new Date("2026-09-22T18:00:00.000Z");
    const plan = planTaskReminderFires(due, [-1440, 0, 1440]);
    expect(plan).toHaveLength(3);
    expect(plan[0]).toMatchObject({
      offsetMinutes: -1440,
      kind: "offset_-1440",
      flowEvent: "task_due_soon",
      fireAtIso: "2026-09-21T18:00:00.000Z",
    });
    expect(plan[1]).toMatchObject({
      offsetMinutes: 0,
      flowEvent: "task_overdue",
      fireAtIso: "2026-09-22T18:00:00.000Z",
    });
    expect(plan[2].fireAtIso).toBe("2026-09-23T18:00:00.000Z");
  });

  it("plans escalation after overdue minutes", () => {
    const due = "2026-09-22T12:00:00.000Z";
    expect(planTaskEscalationFire(due, null)).toBeNull();
    expect(planTaskEscalationFire(due, 0)).toBeNull();
    expect(planTaskEscalationFire(due, 1440)).toEqual({
      fireAtIso: "2026-09-23T12:00:00.000Z",
      kind: "escalate_1440",
    });
  });

  it("returns empty plan for invalid due", () => {
    expect(planTaskReminderFires("not-a-date", [-1440])).toEqual([]);
  });

  describe("parseWallTimeInTimeZone", () => {
    it("keeps absolute Z / offset timestamps as-is", () => {
      const z = parseWallTimeInTimeZone("2026-09-22T18:00:00.000Z", "America/Mazatlan");
      expect(z?.toISOString()).toBe("2026-09-22T18:00:00.000Z");
      const offset = parseWallTimeInTimeZone(
        "2026-09-22T12:00:00-07:00",
        "UTC",
      );
      expect(offset?.toISOString()).toBe("2026-09-22T19:00:00.000Z");
    });

    it("interprets naive wall time in marina IANA zone → UTC", () => {
      // America/Mazatlan is UTC-7 year-round (no DST)
      const d = parseWallTimeInTimeZone(
        "2026-09-22T12:00",
        "America/Mazatlan",
      );
      expect(d?.toISOString()).toBe("2026-09-22T19:00:00.000Z");

      const utc = parseWallTimeInTimeZone("2026-09-22T12:00:00", "UTC");
      expect(utc?.toISOString()).toBe("2026-09-22T12:00:00.000Z");
    });

    it("returns null for empty or unparseable input", () => {
      expect(parseWallTimeInTimeZone("", "UTC")).toBeNull();
      expect(parseWallTimeInTimeZone("not-a-date", "UTC")).toBeNull();
    });
  });
});
