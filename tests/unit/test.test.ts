import { describe, expect, it } from "vitest";
import { addDays } from "../../src/lib/dates";
import { computeTestOutcome, testEndDate, testProgress } from "../../src/lib/test";
import type { TradeTest } from "../../src/lib/types";
import { observation } from "../helpers";

const START = "2026-12-03";

function test(overrides: Partial<TradeTest> = {}): TradeTest {
  return {
    id: "test-1",
    habit: "morning_walk",
    label: "Morning walk",
    direction: "more",
    baselineRate: 0.5,
    target: 4,
    startDate: START,
    endDate: testEndDate(START),
    createdAt: `${START}T08:00:00.000Z`,
    status: "active",
    result: null,
    ...overrides,
  };
}

function readingDays(offsets: number[]): Set<string> {
  return new Set(offsets.map((offset) => addDays(START, offset)));
}

describe("testProgress", () => {
  it("starts on day one", () => {
    expect(testProgress(test(), START)).toMatchObject({
      elapsedDays: 0,
      remainingDays: 7,
      finished: false,
      dayLabel: "Day 1 of 7",
    });
  });

  it("counts seven local days and reports after them", () => {
    expect(testProgress(test(), addDays(START, 6))).toMatchObject({ dayLabel: "Day 7 of 7", finished: false });
    expect(testProgress(test(), addDays(START, 7))).toMatchObject({
      elapsedDays: 7,
      remainingDays: 0,
      finished: true,
      dayLabel: "7 days complete",
    });
  });

  it("does not go backwards before the start", () => {
    expect(testProgress(test(), addDays(START, -2)).dayLabel).toBe("Day 1 of 7");
  });
});

describe("computeTestOutcome", () => {
  const observations = [
    observation(START, "morning_walk"),
    observation(addDays(START, 2), "morning_walk"),
    observation(addDays(START, 5), "morning_walk"),
    observation(addDays(START, 3), "reading"),
    observation(addDays(START, 7), "morning_walk"),
  ];
  const dates = readingDays([0, 1, 2, 3, 4, 5, 6]);

  it("waits until the seventh day has ended", () => {
    expect(computeTestOutcome(test(), observations, dates, addDays(START, 6))).toBeNull();
  });

  it("describes the seven observed days without claiming cause", () => {
    const outcome = computeTestOutcome(test(), observations, dates, addDays(START, 7))!;
    expect(outcome.observedDays).toBe(7);
    expect(outcome.happenedDays).toBe(3);
    expect(outcome.observedRate).toBeCloseTo(3 / 7, 6);
    expect(outcome.baselineRate).toBe(0.5);
    expect(outcome.difference).toBeCloseTo(3 / 7 - 0.5, 6);
    expect(outcome.enoughEvidence).toBe(true);
    expect(outcome.summary).toMatch(/not proof of cause/i);
    expect(outcome.summary).not.toMatch(/caused|because of|proves/i);
  });

  it("keeps the seventh day out of the result window", () => {
    const outcome = computeTestOutcome(test(), observations, dates, addDays(START, 7))!;
    expect(outcome.happenedDays).toBe(3);
  });

  it("says so when there is not enough evidence", () => {
    const thin = [observation(START, "morning_walk")];
    const outcome = computeTestOutcome(test(), thin, readingDays([0, 1]), addDays(START, 7))!;
    expect(outcome.enoughEvidence).toBe(false);
    expect(outcome.summary).toMatch(/silence, not a zero/i);
    expect(outcome.summary).not.toMatch(/caused|proves/i);
  });

  it("counts a habit-day once even if two readers found it", () => {
    const duplicate = [...observations, observation(START, "morning_walk", "good", { id: "second" })];
    const outcome = computeTestOutcome(test(), duplicate, dates, addDays(START, 7))!;
    expect(outcome.happenedDays).toBe(3);
  });

  it("counts only days with a sealed reading in the denominator", () => {
    const outcome = computeTestOutcome(test(), observations, readingDays([0, 2, 4]), addDays(START, 7))!;
    expect(outcome.observedDays).toBe(3);
    expect(outcome.observedRate).toBeCloseTo(1, 6);
  });
});
