import { addDays, daysBetween } from "./dates";
import type { Observation, TradeTest } from "./types";
import { wilson } from "./frequency";

export const TEST_LENGTH_DAYS = 7;
export const MIN_TEST_OBSERVED_DAYS = 3;

export interface TestProgress {
  elapsedDays: number;
  remainingDays: number;
  finished: boolean;
  dayLabel: string;
}

export function testProgress(test: TradeTest, today: string): TestProgress {
  const elapsed = Math.max(0, daysBetween(test.startDate, today));
  const remaining = Math.max(0, TEST_LENGTH_DAYS - elapsed);
  const finished = today >= test.endDate;
  return {
    elapsedDays: Math.min(TEST_LENGTH_DAYS, elapsed),
    remainingDays: remaining,
    finished,
    dayLabel: finished ? "7 days complete" : `Day ${Math.min(TEST_LENGTH_DAYS, elapsed + 1)} of ${TEST_LENGTH_DAYS}`,
  };
}

export interface TestOutcome {
  observedDays: number;
  happenedDays: number;
  observedRate: number;
  baselineRate: number;
  difference: number;
  low: number;
  high: number;
  enoughEvidence: boolean;
  summary: string;
}

export function testEndDate(startDate: string): string {
  return addDays(startDate, TEST_LENGTH_DAYS);
}

/**
 * The result describes the seven days and compares them with the stored
 * baseline. It never claims that the change caused the difference, and a
 * day without a sealed reading is left out rather than counted as a zero.
 */
export function computeTestOutcome(
  test: TradeTest,
  observations: Observation[],
  readingDates: Set<string>,
  today: string,
): TestOutcome | null {
  if (today < test.endDate) return null;
  const days: string[] = [];
  for (let i = 0; i < TEST_LENGTH_DAYS; i += 1) days.push(addDays(test.startDate, i));
  const observedDays = days.filter((date) => readingDates.has(date)).length;
  const happenedDays = new Set(
    observations
      .filter((o) => o.habit === test.habit && o.date >= test.startDate && o.date < test.endDate)
      .map((o) => o.date),
  ).size;
  const observedRate = observedDays ? happenedDays / observedDays : 0;
  const interval = wilson(observedRate, observedDays);
  const enoughEvidence = observedDays >= MIN_TEST_OBSERVED_DAYS;
  const difference = observedRate - test.baselineRate;
  const direction = difference > 0.02 ? "above" : difference < -0.02 ? "below" : "near";
  const summary = enoughEvidence
    ? `You wrote on ${observedDays} of the 7 days, and ${test.label.toLowerCase()} appeared on ${happenedDays}. That is ${direction} the three-week baseline; this is what the days show, not proof of cause.`
    : `You wrote on ${observedDays} of the 7 days. Fewer than three sealed days is not enough evidence for a result; that is silence, not a zero.`;
  return {
    observedDays,
    happenedDays,
    observedRate,
    baselineRate: test.baselineRate,
    difference,
    low: interval.low,
    high: interval.high,
    enoughEvidence,
    summary,
  };
}
