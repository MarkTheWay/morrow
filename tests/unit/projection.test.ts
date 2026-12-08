import { describe, expect, it } from "vitest";
import type { HabitEvidence } from "../../src/lib/frequency";
import {
  HORIZONS,
  ageFromBirthYear,
  buildFuture,
  formatSpan,
  horizonValue,
} from "../../src/lib/projection";

const TODAY = new Date(2026, 11, 3, 12);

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
    rate: 0.8,
    low: 0.5,
    high: 0.95,
    confidence: "Strong",
    enoughEvidence: true,
    observations: [],
    ...overrides,
  };
}

describe("horizonValue", () => {
  it("multiplies a per-reading-day rate by calendar days", () => {
    const value = horizonValue(habit(), 365, "1 year");
    expect(value.weeks).toBeCloseTo(52.142857, 3);
    expect(value.count).toBeCloseTo(292, 6);
    expect(value.lowCount).toBeCloseTo(182.5, 6);
    expect(value.highCount).toBeCloseTo(346.75, 6);
  });
});

describe("formatSpan", () => {
  it("never invents more precision than the rate can carry", () => {
    expect(formatSpan(10)).toBe("10 days");
    expect(formatSpan(30)).toBe("30 days");
    expect(formatSpan(91)).toBe("3.0 months");
    expect(formatSpan(365)).toBe("12.0 months");
    expect(formatSpan(730)).toBe("24.0 months");
    expect(formatSpan(3650)).toBe("10.0 years");
  });
});

describe("ageFromBirthYear", () => {
  it("uses year precision only", () => {
    expect(ageFromBirthYear(1972, TODAY)).toBe(54);
  });
});

describe("buildFuture", () => {
  it("builds every horizon from eligible habits only", () => {
    const view = buildFuture([habit(), habit({ habit: "reading", enoughEvidence: false })], null, TODAY);
    expect(view.horizons).toHaveLength(HORIZONS.length);
    expect(view.habits).toHaveLength(1);
    expect(view.noBirthYear).toBe(true);
    expect(view.horizons[3].count).toBeCloseTo(292, 6);
  });

  it("stops at sixty with a labelled boundary", () => {
    const view = buildFuture([habit()], 1968, TODAY);
    expect(view.already60).toBe(false);
    expect(view.capped).toBe(true);
    const last = view.horizons.at(-1)!;
    expect(last.label).toBe("Until 60");
    expect(last.days).toBe(394);
    expect(view.horizons.some((h) => h.days === 1825)).toBe(false);
  });

  it("shows nothing past sixty", () => {
    const view = buildFuture([habit()], 1960, TODAY);
    expect(view.already60).toBe(true);
    expect(view.horizons).toEqual([]);
    expect(view.habits[0].horizons).toEqual([]);
  });
});
