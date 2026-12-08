import type { HabitEvidence } from "./frequency";
import { daysAtDailyRate, daysAtWeeklyRate, horizonValue } from "./projection";
import type { Polarity } from "./types";

export interface TradePreview {
  habit: string;
  label: string;
  polarity: Polarity;
  direction: "more" | "less";
  target: number;
  horizonLabel: string;
  horizonDays: number;
  /** The whole mix, all eligible habits held together. */
  currentCount: number;
  changedCount: number;
  delta: number;
  /** The selected habit alone, in days. */
  currentSelectedDays: number;
  changedSelectedDays: number;
  caveat: string;
}

export function tradeValidTarget(target: number): boolean {
  return Number.isFinite(target) && target >= 0 && target <= 7 && Math.round(target * 2) === target * 2;
}

export function previewTrade(
  habits: HabitEvidence[],
  selectedHabit: string,
  direction: "more" | "less",
  target: number,
  horizonDays: number,
  horizonLabel: string,
): TradePreview | null {
  if (!tradeValidTarget(target)) return null;
  const selected = habits.find((h) => h.habit === selectedHabit && h.enoughEvidence);
  if (!selected) return null;
  const eligible = habits.filter((h) => h.enoughEvidence);
  const values = eligible.map((h) => horizonValue(h, horizonDays, horizonLabel));
  const currentCount = values.reduce((sum, v) => sum + v.count, 0);
  const selectedValue = values[eligible.findIndex((h) => h.habit === selectedHabit)];
  const changedSelectedDays = target * (horizonDays / 7);
  const changedCount = currentCount - selectedValue.count + changedSelectedDays;
  return {
    habit: selectedHabit,
    label: selected.label,
    polarity: selected.polarity,
    direction,
    target,
    horizonLabel,
    horizonDays,
    currentCount,
    changedCount,
    delta: changedCount - currentCount,
    currentSelectedDays: selectedValue.count,
    changedSelectedDays,
    caveat:
      "This is arithmetic, not advice. Every other habit is held constant, and Morrow cannot know what this change displaces.",
  };
}

export interface ForkValue {
  currentDays: number;
  changedDays: number;
  deltaDays: number;
  currentRate: number;
  target: number;
}

/** One habit, two rates, the same horizon. The fork's only arithmetic. */
export function forkValue(evidence: HabitEvidence, target: number, days = 365): ForkValue {
  const currentDays = daysAtDailyRate(evidence.rate, days);
  const changedDays = daysAtWeeklyRate(target, days);
  return {
    currentDays,
    changedDays,
    deltaDays: changedDays - currentDays,
    currentRate: evidence.rate,
    target,
  };
}
