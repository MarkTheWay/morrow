import type { HabitEvidence } from "./frequency";
import type { Polarity } from "./types";

export const HORIZONS = [
  { label: "1 month", days: 30 },
  { label: "3 months", days: 91 },
  { label: "6 months", days: 182 },
  { label: "1 year", days: 365 },
  { label: "5 years", days: 1825 },
  { label: "10 years", days: 3650 },
];

export interface HorizonValue {
  label: string;
  days: number;
  weeks: number;
  count: number;
  lowCount: number;
  highCount: number;
  until60: boolean;
}

export interface HabitFuture {
  habit: string;
  label: string;
  polarity: Polarity;
  rate: number;
  horizons: HorizonValue[];
  sourceCount: number;
}

export interface FutureView {
  horizons: HorizonValue[];
  habits: HabitFuture[];
  capped: boolean;
  already60: boolean;
  noBirthYear: boolean;
}

export function ageFromBirthYear(birthYear: number, today = new Date()): number {
  return today.getFullYear() - birthYear;
}

export function weeksFor(days: number): number {
  return days / 7;
}

/** Occasions expected over `days` when `rate` is a probability per reading day. */
export function daysAtDailyRate(rate: number, days: number): number {
  return rate * days;
}

/** Occasions expected over `days` when `weeklyRate` is days per week. */
export function daysAtWeeklyRate(weeklyRate: number, days: number): number {
  return weeklyRate * weeksFor(days);
}

export function monthsFromDays(days: number): number {
  return days / 30.4375;
}

export function formatCount(n: number): string {
  return Math.round(n).toLocaleString();
}

/** "5.1 months" or "1.4 years", never a decimal place that pretends precision. */
export function formatSpan(days: number): string {
  const months = monthsFromDays(days);
  if (months >= 24) return `${(months / 12).toFixed(1)} years`;
  if (months >= 1) return `${months.toFixed(1)} months`;
  return `${Math.max(0, Math.round(days))} days`;
}

export function horizonValue(evidence: HabitEvidence, days: number, label: string): HorizonValue {
  const weeks = weeksFor(days);
  return {
    label,
    days,
    weeks,
    count: daysAtDailyRate(evidence.rate, days),
    lowCount: daysAtDailyRate(evidence.low, days),
    highCount: daysAtDailyRate(evidence.high, days),
    until60: false,
  };
}

function until60Days(birthYear: number, today: Date): number | null {
  const sixtieth = new Date(birthYear + 60, 0, 1, 12);
  const days = Math.round((sixtieth.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  return days > 0 ? days : null;
}

interface AllowedHorizon {
  label: string;
  days: number;
  until60: boolean;
}

function allowedHorizons(
  birthYear: number | null,
  today: Date,
): { list: AllowedHorizon[]; capped: boolean; already60: boolean } {
  if (birthYear === null) {
    return { list: HORIZONS.map((h) => ({ ...h, until60: false })), capped: false, already60: false };
  }
  const age = ageFromBirthYear(birthYear, today);
  if (age >= 60) return { list: [], capped: true, already60: true };
  const boundary = until60Days(birthYear, today);
  if (boundary === null) return { list: [], capped: true, already60: true };
  const list: AllowedHorizon[] = [];
  let capped = false;
  for (const h of HORIZONS) {
    if (h.days >= boundary) {
      capped = true;
      if (boundary > (list.at(-1)?.days ?? 0)) {
        list.push({ label: "Until 60", days: boundary, until60: true });
      }
      break;
    }
    list.push({ ...h, until60: false });
  }
  return { list, capped, already60: false };
}

export function buildFuture(habits: HabitEvidence[], birthYear: number | null, today: Date): FutureView {
  const eligible = habits.filter((h) => h.enoughEvidence);
  const allowed = allowedHorizons(birthYear, today);

  const habitFutures: HabitFuture[] = eligible.map((h) => ({
    habit: h.habit,
    label: h.label,
    polarity: h.polarity,
    rate: h.rate,
    horizons: allowed.list.map((hv) => horizonValue(h, hv.days, hv.label)),
    sourceCount: h.observations.length,
  }));

  const horizons: HorizonValue[] = allowed.list.map((hv) => {
    const values = habitFutures.map((h) => h.horizons.find((x) => x.days === hv.days)!).filter(Boolean);
    return {
      label: hv.label,
      days: hv.days,
      weeks: weeksFor(hv.days),
      count: values.reduce((sum, v) => sum + v.count, 0),
      lowCount: values.reduce((sum, v) => sum + v.lowCount, 0),
      highCount: values.reduce((sum, v) => sum + v.highCount, 0),
      until60: hv.until60,
    };
  });

  return {
    horizons,
    habits: habitFutures,
    capped: allowed.capped,
    already60: allowed.already60,
    noBirthYear: birthYear === null,
  };
}
