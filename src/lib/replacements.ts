import { ideasForHabit } from "./ideas";
import type { Observation } from "./types";

const familiarActivities = [
  /\b(?:walk\w*|stroll\w*|hiking)\b/i,
  /\b(?:music|songs?|playlist|guitar|piano|instrument)\b/i,
  /\b(?:read\w*|books?|novel|chapter)\b/i,
  /\b(?:journal\w*|writing|write|wrote)\b/i,
  /\b(?:exercise|yoga|stretch\w*|workout)\b/i,
  /\b(?:friends?|reaching out|called|texted|messaged)\b/i,
  /\b(?:draw\w*|sketch\w*|paint\w*)\b/i,
  /\b(?:puzzles?|crossword|sudoku)\b/i,
];

type HabitContext = Pick<Observation, "habit" | "label" | "quote" | "match">;

export function replacements(context: HabitContext, history: Observation[]) {
  const { habit, label, quote, match } = context;
  const [primary, ...options] = ideasForHabit(habit, label, quote, match);
  if (!primary) return [];
  // History can reorder the relevant alternatives, never introduce an unrelated one.
  const ranked = options.map(text => {
    const activities = familiarActivities.filter(pattern => pattern.test(text));
    const days = new Set<string>();
    for (const obs of history) {
      if (obs.polarity !== "good") continue;
      const name = (obs.habit + " " + obs.label).replaceAll("_", " ");
      if (activities.some(pattern => pattern.test(name))) days.add(obs.date);
    }
    return { text, familiar: days.size };
  });
  ranked.sort((a, b) => b.familiar - a.familiar);
  return [{ text: primary, familiar: 0 }, ...ranked.slice(0, 2)];
}
