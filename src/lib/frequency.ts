import { lastNDays, weekIndex } from "./dates";
import type { AppData, DomainId, Observation, Polarity } from "./types";

export type Confidence = "Strong" | "Steady" | "Thin";

export interface HabitEvidence {
  habit: string;
  label: string;
  polarity: Polarity;
  domains: DomainId[];
  unit: string;
  /** Days in the window with a sealed or saved reading. The honest denominator. */
  observedDays: number;
  happenedDays: number;
  distinctWeeks: number;
  rate: number;
  low: number;
  high: number;
  confidence: Confidence;
  enoughEvidence: boolean;
  observations: Observation[];
}

export interface DayTick {
  date: string;
  written: boolean;
  reading: boolean;
  safety: boolean;
  today: boolean;
}

export interface EvidenceSummary {
  window: string[];
  writtenDays: number;
  readingDays: number;
  ticks: DayTick[];
  habits: HabitEvidence[];
  hasAnyEvidence: boolean;
}

const Z = 1.2815515655446004;

/** A per-reading-day probability expressed as days per week. */
export function perWeek(rate: number): number {
  return rate * 7;
}

export function wilson(rate: number, n: number): { low: number; high: number } {
  if (n <= 0) return { low: 0, high: 0 };
  const p = Math.min(1, Math.max(0, rate));
  const denom = 1 + (Z * Z) / n;
  const center = (p + (Z * Z) / (2 * n)) / denom;
  const margin = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / denom;
  return { low: Math.max(0, center - margin), high: Math.min(1, center + margin) };
}

/** The dates with a saved reading: the days the reader could see. A written
 * day that closed without a reading is silence, not a reading day. */
export function readingDates(data: AppData): Set<string> {
  return new Set(
    data.entries
      .filter((entry) => entry.savedAt && !entry.safetySaved && entry.text.trim())
      .map((entry) => entry.date),
  );
}

function uniqueObservations(observations: Observation[]): Observation[] {
  const byHabitDay = new Map<string, Observation>();
  for (const obs of observations) {
    const key = `${obs.habit}|${obs.date}`;
    if (!byHabitDay.has(key)) byHabitDay.set(key, obs);
  }
  return [...byHabitDay.values()];
}

export function getEvidence(data: AppData, today: string): EvidenceSummary {
  const window = lastNDays(today, 21);
  const inWindow = new Set(window);
  const entries = data.entries.filter((e) => inWindow.has(e.date));
  const readings = readingDates(data);
  const readingDays = window.filter((date) => readings.has(date)).length;
  const writtenDays = new Set(entries.filter((e) => e.text.trim()).map((e) => e.date)).size;
  const observations = data.observations.filter((o) => inWindow.has(o.date));

  const byHabit = new Map<string, Observation[]>();
  for (const obs of uniqueObservations(observations)) {
    const list = byHabit.get(obs.habit) ?? [];
    list.push(obs);
    byHabit.set(obs.habit, list);
  }

  const habits: HabitEvidence[] = [];
  for (const [habit, list] of byHabit) {
    const dates = [...new Set(list.map((o) => o.date))];
    const happenedDays = dates.length;
    const weeks = new Set(dates.map((date) => weekIndex(date, today)).filter((index) => index >= 0));
    const rate = readingDays > 0 ? happenedDays / readingDays : 0;
    const interval = wilson(rate, readingDays);
    const distinctWeeks = weeks.size;
    const enough = readingDays >= 5 && happenedDays >= 2 && distinctWeeks >= 2;
    const confidence: Confidence =
      readingDays >= 14 && happenedDays >= 6 && distinctWeeks >= 3
        ? "Strong"
        : readingDays >= 7 && happenedDays >= 3 && distinctWeeks >= 2
          ? "Steady"
          : "Thin";
    const latest = [...list].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const domains: DomainId[] = [...new Set(list.flatMap((obs) => obs.domains))];
    habits.push({
      habit,
      label: latest.label,
      polarity: latest.polarity,
      domains,
      unit: latest.unit,
      observedDays: readingDays,
      happenedDays,
      distinctWeeks,
      rate,
      low: interval.low,
      high: interval.high,
      confidence,
      enoughEvidence: enough,
      observations: [...list].sort((a, b) => (a.date < b.date ? 1 : -1)),
    });
  }

  habits.sort((a, b) => {
    if (a.polarity !== b.polarity) return a.polarity === "good" ? -1 : 1;
    if (a.happenedDays !== b.happenedDays) return b.happenedDays - a.happenedDays;
    return a.label.localeCompare(b.label);
  });

  const ticks: DayTick[] = window.map((date) => {
    const entry = entries.find((e) => e.date === date);
    return {
      date,
      written: Boolean(entry?.text.trim()),
      reading: Boolean(entry?.savedAt && !entry.safetySaved),
      safety: Boolean(entry?.safetySaved),
      today: date === today,
    };
  });

  return {
    window,
    writtenDays,
    readingDays,
    ticks,
    habits,
    hasAnyEvidence: habits.some((h) => h.enoughEvidence),
  };
}
