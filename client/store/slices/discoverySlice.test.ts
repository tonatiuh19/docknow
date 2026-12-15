import { describe, expect, it } from "vitest";
import reducer, { loadMoreMarinas, searchMarinas } from "@/store/slices/discoverySlice";
import type { Marina } from "@shared/api";

const page = (ids: number[], total = 50) => ({
  marinas: ids.map((id) => ({ id }) as Marina),
  pagination: { total, limit: 20, offset: 0, hasMore: true },
});
const init = () => reducer(undefined, { type: "@@init" });

describe("discovery slice: fast filter changes", () => {
  it("only the newest search may replace the results, and each replacement bumps resultsVersion", () => {
    let s = init();
    s = reducer(s, searchMarinas.pending("old", {}));
    s = reducer(s, searchMarinas.pending("new", {}));
    s = reducer(s, searchMarinas.fulfilled(page([2]), "new", {}));
    expect(s.resultsVersion).toBe(1);
    expect(s.loading.search).toBe(false);
    // The slower, older search answers last: ignored.
    s = reducer(s, searchMarinas.fulfilled(page([1]), "old", {}));
    expect(s.marinas.map((m) => m.id)).toEqual([2]);
    expect(s.resultsVersion).toBe(1);
  });

  it("keeps loading until the newest search answers", () => {
    let s = init();
    s = reducer(s, searchMarinas.pending("a", {}));
    s = reducer(s, searchMarinas.pending("b", {}));
    s = reducer(s, searchMarinas.fulfilled(page([1]), "a", {}));
    expect(s.loading.search).toBe(true);
  });

  it("drops a load-more page that belongs to a previous search", () => {
    let s = init();
    s = reducer(s, searchMarinas.pending("first", {}));
    s = reducer(s, searchMarinas.fulfilled(page([1, 2]), "first", {}));
    s = reducer(s, loadMoreMarinas.pending("more"));
    // Filters change while page 2 loads.
    s = reducer(s, searchMarinas.pending("second", {}));
    s = reducer(s, searchMarinas.fulfilled(page([9]), "second", {}));
    s = reducer(s, loadMoreMarinas.fulfilled({ ...page([3, 4]), searchRequestId: "first" }, "more"));
    expect(s.marinas.map((m) => m.id)).toEqual([9]);
    expect(s.loading.loadMore).toBe(false);
  });

  it("appends a load-more page of the current search", () => {
    let s = init();
    s = reducer(s, searchMarinas.pending("cur", {}));
    s = reducer(s, searchMarinas.fulfilled(page([1]), "cur", {}));
    s = reducer(s, loadMoreMarinas.fulfilled({ ...page([2]), searchRequestId: "cur" }, "more"));
    expect(s.marinas.map((m) => m.id)).toEqual([1, 2]);
    expect(s.resultsVersion).toBe(1);
  });
});
