import { describe, expect, it } from "vitest";
import {
  addDays,
  dateKey,
  daysBetween,
  isDateKey,
  lastNDays,
  monthGrid,
  parseDateKey,
  todayKey,
  weekIndex,
} from "../../src/lib/dates";
import { dayNumber } from "../../src/lib/useToday";

describe("local date keys", () => {
  it("formats a local date without moving it across a timezone", () => {
    expect(dateKey(new Date(2026, 11, 3, 23, 30))).toBe("2026-12-03");
    expect(todayKey(new Date(2026, 0, 1, 0, 1))).toBe("2026-01-01");
  });

  it("parses at midday so neighbouring days stay stable", () => {
    expect(parseDateKey("2026-12-03").getHours()).toBe(12);
  });

  it("accepts a real calendar day and refuses a rolled-over one", () => {
    expect(isDateKey("2026-12-03")).toBe(true);
    expect(isDateKey("2028-02-29")).toBe(true);
    expect(isDateKey("2026-02-29")).toBe(false);
    expect(isDateKey("2026-13-01")).toBe(false);
    expect(isDateKey("2026-12-3")).toBe(false);
    expect(isDateKey("soon")).toBe(false);
  });
});

describe("addDays", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("daysBetween", () => {
  it("counts calendar days", () => {
    expect(daysBetween("2026-12-03", "2026-12-10")).toBe(7);
    expect(daysBetween("2026-12-10", "2026-12-03")).toBe(-7);
  });
});

describe("lastNDays", () => {
  it("ends today and includes exactly n days", () => {
    const days = lastNDays("2026-12-03", 21);
    expect(days).toHaveLength(21);
    expect(days.at(0)).toBe("2026-11-13");
    expect(days.at(-1)).toBe("2026-12-03");
  });
});

describe("weekIndex", () => {
  it("weights today's week at zero and the oldest at two", () => {
    expect(weekIndex("2026-12-03", "2026-12-03")).toBe(0);
    expect(weekIndex("2026-11-26", "2026-12-03")).toBe(1);
    expect(weekIndex("2026-11-19", "2026-12-03")).toBe(2);
  });

  it("excludes days outside the window", () => {
    expect(weekIndex("2026-11-12", "2026-12-03")).toBe(-1);
    expect(weekIndex("2026-12-04", "2026-12-03")).toBe(-1);
  });
});

describe("dayNumber", () => {
  it("counts the local day the journal started, not the UTC date", () => {
    const firstMorning = new Date(2026, 11, 8, 0, 15).toISOString();
    expect(dayNumber(firstMorning, "2026-12-08")).toBe(1);
  });

  it("moves to day two on the next local day", () => {
    expect(dayNumber(new Date(2026, 11, 8, 9, 0).toISOString(), "2026-12-09")).toBe(2);
  });
});

describe("monthGrid", () => {
  it("starts on Monday and covers six weeks", () => {
    const grid = monthGrid(2026, 11);
    expect(grid).toHaveLength(42);
    expect(grid[0].key).toBe("2026-11-30");
    expect(grid[0].inMonth).toBe(false);
    expect(grid[3].key).toBe("2026-12-03");
    expect(grid[3].inMonth).toBe(true);
  });
});
