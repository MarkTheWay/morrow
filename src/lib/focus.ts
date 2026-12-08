import type { AppData, Focus } from "./types";

/**
 * What the days show since the person chose a target. Only saved readings
 * count. A day without a reading is silence, not a day the habit was absent.
 */
export interface FocusEvidence {
  readingDays: number;
  oldHabitDays: number;
  quietDays: number;
}

export function getFocusEvidence(data: AppData, focus: Focus, today: string): FocusEvidence {
  const readingDates = new Set(
    data.entries
      .filter(
        (entry) =>
          entry.date >= focus.startDate &&
          entry.date <= today &&
          Boolean(entry.savedAt) &&
          !entry.safetySaved &&
          entry.text.trim(),
      )
      .map((entry) => entry.date),
  );

  const oldDates = new Set(
    data.observations
      .filter((observation) => observation.habit === focus.habit && readingDates.has(observation.date))
      .map((observation) => observation.date),
  );

  const readingDays = readingDates.size;
  const oldHabitDays = oldDates.size;
  return { readingDays, oldHabitDays, quietDays: readingDays - oldHabitDays };
}
