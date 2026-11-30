import { describe, expect, it } from "vitest";
import { allowedStatusIds } from "./hostTasks";

describe("allowedStatusIds", () => {
  const transitions = [
    { fromStatusId: 1, toStatusId: 2 },
    { fromStatusId: 1, toStatusId: 3 },
    { fromStatusId: 2, toStatusId: 4 },
    { fromStatusId: 3, toStatusId: 2 },
  ];

  it("includes current status and reachable targets only", () => {
    expect(allowedStatusIds(1, transitions).sort((a, b) => a - b)).toEqual([
      1, 2, 3,
    ]);
    expect(allowedStatusIds(2, transitions).sort((a, b) => a - b)).toEqual([
      2, 4,
    ]);
  });

  it("returns only current when no outgoing transitions", () => {
    expect(allowedStatusIds(4, transitions)).toEqual([4]);
    expect(allowedStatusIds(99, [])).toEqual([99]);
  });
});
