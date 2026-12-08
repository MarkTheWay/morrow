import { describe, expect, it } from "vitest";
import { perWeek, type HabitEvidence } from "../../src/lib/frequency";
import { forkValue, previewTrade, tradeValidTarget } from "../../src/lib/trade";

function habit(overrides: Partial<HabitEvidence> = {}): HabitEvidence {
  return {
    habit: "morning_walk",
    label: "Morning walk",
    polarity: "good",
    domains: ["health"],
    unit: "morning walks",
    observedDays: 10,
    happenedDays: 8,
    distinctWeeks: 3,
    rate: 1,
    low: 0.8,
    high: 1,
    confidence: "Strong",
    enoughEvidence: true,
    observations: [],
    ...overrides,
  };
}

const HABITS = [
  habit({ habit: "morning_walk", label: "Morning walk", rate: 0.2 }),
  habit({ habit: "reading", label: "Reading", rate: 0.3 }),
  habit({ habit: "drinking", label: "Drinking", polarity: "bad", rate: 0.1 }),
];

describe("tradeValidTarget", () => {
  it("accepts whole and half days from none to every day", () => {
    for (const target of [0, 0.5, 1, 3.5, 7]) expect(tradeValidTarget(target)).toBe(true);
  });

  it("rejects impossible or over-precise targets", () => {
    for (const target of [-0.5, 7.5, 1.25, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(tradeValidTarget(target)).toBe(false);
    }
  });
});

describe("previewTrade", () => {
  it("changes only the selected habit and holds the others constant", () => {
    const preview = previewTrade(HABITS, "morning_walk", "more", 2, 365, "1 year")!;
    const weeks = 365 / 7;
    expect(preview.currentCount).toBeCloseTo(0.6 * 365, 6);
    expect(preview.changedCount).toBeCloseTo(0.6 * 365 - 0.2 * 365 + 2 * weeks, 6);
    expect(preview.currentSelectedDays).toBeCloseTo(0.2 * 365, 6);
    expect(preview.changedSelectedDays).toBeCloseTo(2 * weeks, 6);
    expect(preview.delta).toBeCloseTo(2 * weeks - 0.2 * 365, 6);
  });

  it("washes the selected habit out before adding the new target", () => {
    const preview = previewTrade(HABITS, "morning_walk", "less", 0, 30, "1 month")!;
    expect(preview.changedCount).toBeCloseTo(0.4 * 30, 6);
    expect(preview.delta).toBeCloseTo(-0.2 * 30, 6);
  });

  it("states the limit of the arithmetic", () => {
    const preview = previewTrade(HABITS, "morning_walk", "more", 2, 365, "1 year")!;
    expect(preview.caveat).toMatch(/not advice/i);
    expect(preview.caveat).toMatch(/cannot know what this change displaces/i);
    expect(preview.caveat).not.toMatch(/will make|guarantee/i);
  });

  it("returns nothing without a qualifying habit or a valid target", () => {
    expect(previewTrade(HABITS, "morning_walk", "more", 1.25, 365, "1 year")).toBeNull();
    expect(previewTrade(HABITS, "unknown", "more", 1, 365, "1 year")).toBeNull();
    expect(
      previewTrade([habit({ habit: "morning_walk", enoughEvidence: false })], "morning_walk", "more", 1, 365, "1 year"),
    ).toBeNull();
  });
});

describe("forkValue", () => {
  it("turns a daily rate and a weekly target into the same year", () => {
    const value = forkValue(habit({ rate: 0.5 }), 3, 365);
    expect(value.currentDays).toBeCloseTo(182.5, 6);
    expect(value.changedDays).toBeCloseTo(156.428571, 3);
    expect(value.deltaDays).toBeCloseTo(-26.071429, 3);
  });

  it("can go down without calling it a failure", () => {
    const value = forkValue(habit({ rate: 0.5, polarity: "bad" }), 1, 365);
    expect(value.deltaDays).toBeLessThan(0);
  });

  it("reads eleven of fourteen days as five and a half a week", () => {
    expect(perWeek(11 / 14)).toBeCloseTo(5.5, 6);
  });
});
