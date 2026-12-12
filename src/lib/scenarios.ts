import type { DomainId, Observation, Polarity } from "./types";
import type { HabitEvidence } from "./frequency";
import { ideaForHabit, UNSAFE_IDEA } from "./ideas";

/**
 * A scenario is not a forecast. It is one general possibility the app is
 * allowed to name next to a habit the person actually wrote about. The
 * catalog is fixed and reviewed, so no model can invent a health outcome.
 *
 * Every line answers the same question: if this pattern kept repeating, what
 * could become easier or harder? The wording stays conditional ("can"),
 * never certain ("will"), and never names a diagnosis, a disease, a weight,
 * a lifespan or a guaranteed result.
 */
export const SCENARIO_VERSION = "2026-12-12.1";

export interface ScenarioDef {
  id: string;
  domain: DomainId;
  /** Matched against the habit key and the label, never the raw entry. */
  habits: RegExp;
  polarity: Polarity;
  title: string;
  possibility: string;
  limit: string;
}

/**
 * Copy that would turn a possibility into a promise or a medical claim.
 * Tests run the whole catalog through it, so a future edit cannot quietly
 * add one.
 */
export const UNSAFE_SCENARIO_COPY =
  /\b(?:doctor|medicine|medication|therapy|therapist|diagnos\w*|detox|withdraw\w*|calorie\w*|weight|diet\w*|dose|prescri\w*|disease\w*|lifespan|mortality|cure[sd]?|treat(?:s|ed|ment)?|guarantee\w*|prevent\w*)\b/i;

export const SCENARIOS: ScenarioDef[] = [
  {
    id: "smoking",
    domain: "health",
    habits: /\b(?:smoking|smoke|smoked|cigarettes?|vaping|vape|vaped|nicotine|tobacco)\b/i,
    polarity: "bad",
    title: "Smoking or vaping",
    possibility: "When a break regularly includes smoking or vaping, the break itself can become a reminder to reach for it.",
    limit: "Only you can tell which moments bring the urge back.",
  },
  {
    id: "movement",
    domain: "health",
    habits: /\b(?:gym|workout|worked out|exercise|exercised|walk|walked|run|running|hike|hiked|swim|swam|cycle|cycled|stretch|stretched|yoga)\b/i,
    polarity: "good",
    title: "Movement",
    possibility:
      "Regular movement can make everyday physical tasks feel easier, and it can add a steady point to a week.",
    limit: "How much this matters, and whether it happens, depends on your body and your life in ways this journal cannot see.",
  },
  {
    id: "skipped-movement",
    domain: "health",
    habits: /\b(?:skipped|missed)\s+(?:the\s+)?(?:gym|workout|walk|run)\b/i,
    polarity: "bad",
    title: "Skipped movement",
    possibility: "Skipping movement can make it feel harder to start again, and it can take away a steady point.",
    limit: "One skipped day is a fact about that day, not a verdict on the next one.",
  },
  {
    id: "late-nights",
    domain: "energy",
    habits: /\b(?:late[_ ]night|stayed up|slept at|late at night|insomnia)\b/i,
    polarity: "bad",
    title: "Late nights",
    possibility: "Repeated late nights can make mornings feel harder and leave less room for rest.",
    limit: "How your body responds is not something this journal can measure.",
  },
  {
    id: "early-nights",
    domain: "energy",
    habits: /\b(?:early[_ ]night|early nights|asleep early|in bed early)\b/i,
    polarity: "good",
    title: "Earlier nights",
    possibility: "An earlier night can make the next morning feel different, and it can leave more room for rest.",
    limit: "The effect may not happen, and this journal cannot measure how you sleep.",
  },
  {
    id: "alcohol",
    domain: "health",
    habits: /\b(?:drinking|drank|alcohol|beers?|wine|whisk(?:y|ey)|vodka|cocktails?)\b/i,
    polarity: "bad",
    title: "Drinking",
    possibility: "Frequent drinking can affect sleep and how the next day feels.",
    limit: "The journal records what you wrote, not what your body is doing. This is not a medical assessment.",
  },
  {
    id: "alcohol-free",
    domain: "health",
    habits: /\b(?:no alcohol|alcohol[- ]free|didn'?t drink|did not drink|sober|stayed dry)\b/i,
    polarity: "good",
    title: "Alcohol-free days",
    possibility: "Alcohol-free days can leave more room for rest and for mornings that start the way you want.",
    limit: "This is a general possibility, not a prediction about your body.",
  },
  {
    id: "screens",
    domain: "mind",
    habits: /\b(?:scroll|scrolled|scrolling|doomscroll|on my phone|on the phone|screen time)\b/i,
    polarity: "bad",
    title: "Time on the screen",
    possibility: "Long stretches on the screen can crowd out rest, attention, or time you wanted elsewhere.",
    limit: "The journal shows when the habit appeared, not what it displaced.",
  },
  {
    id: "reading",
    domain: "mind",
    habits: /\b(?:read|reading|book|studied|study|learning)\b/i,
    polarity: "good",
    title: "Reading and learning",
    possibility: "Reading can give attention a quieter place to land, and it can keep a line of thought going across days.",
    limit: "This is a general possibility, not a promise about focus or memory.",
  },
  {
    id: "cooking",
    domain: "home",
    habits: /\b(?:cook|cooked|cooking|home[- ]cooked|made (?:a )?meal)\b/i,
    polarity: "good",
    title: "Cooking at home",
    possibility: "Cooking at home can make meals and spending easier to plan.",
    limit: "This is a general possibility, not advice about what or how much to eat.",
  },
  {
    id: "procrastination",
    domain: "work",
    habits: /\b(?:procrastinat\w*|putting (?:it|things) off|put it off)\b/i,
    polarity: "bad",
    title: "Putting tasks off",
    possibility: "Putting tasks off can make the next attempt feel heavier, and it can take time from other things.",
    limit: "The journal cannot know why a task waited or what else was happening.",
  },
  {
    id: "working-late",
    domain: "work",
    habits: /\b(?:worked late|working late|stayed late|late at (?:the )?(?:office|work))\b/i,
    polarity: "bad",
    title: "Working late",
    possibility: "Working late can leave less time for rest and for the people at home.",
    limit: "This is a general possibility, not a judgment about your work or your commitments.",
  },
  {
    id: "reaching-out",
    domain: "relationships",
    habits: /\b(?:called|texted|messaged|visited|checked in|reached out|saw (?:a )?friend)\b/i,
    polarity: "good",
    title: "Reaching out",
    possibility: "Reaching out can keep the people you care about closer, and it can make a hard day feel less alone.",
    limit: "The journal cannot know how the other person felt or what the contact meant.",
  },
];

export interface ScenarioView {
  id: string;
  domain: DomainId;
  title: string;
  possibility: string;
  limit: string;
  polarity: Polarity;
  habit: string;
  label: string;
  unit: string;
  happenedDays: number;
  readingDays: number;
  observations: Observation[];
  /** One optional experiment for a bad habit. Empty for a good habit. */
  experiment: string;
}

function matches(def: ScenarioDef, habit: HabitEvidence): boolean {
  if (habit.polarity !== def.polarity) return false;
  return def.habits.test(`${habit.habit} ${habit.label}`);
}

/**
 * Pairs confirmed habits with the fixed catalog. A habit only earns a card
 * once it has enough evidence, so a single sentence never becomes a scenario.
 */
export function buildScenarios(habits: HabitEvidence[]): ScenarioView[] {
  const out: ScenarioView[] = [];
  const seen = new Set<string>();
  for (const habit of habits) {
    if (!habit.enoughEvidence) continue;
    if (!habit.observations.length) continue;
    const matched = SCENARIOS.filter((def) => matches(def, habit));
    if (!matched.length && habit.polarity === "bad" && habit.domains.length) {
      const experiment = ideaForHabit(habit.habit, habit.label, habit.observations[0].quote, habit.observations[0].match);
      if (experiment) out.push({
        id: `habit|${habit.habit}`, domain: habit.domains[0], title: habit.label,
        possibility: "", limit: "", polarity: habit.polarity, habit: habit.habit,
        label: habit.label, unit: habit.unit, happenedDays: habit.happenedDays,
        readingDays: habit.observedDays, observations: habit.observations, experiment,
      });
    }
    for (const def of matched) {
      const key = `${def.id}|${habit.habit}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: key,
        domain: def.domain,
        title: def.title,
        possibility: def.possibility,
        limit: def.limit,
        polarity: habit.polarity,
        habit: habit.habit,
        label: habit.label,
        unit: habit.unit,
        happenedDays: habit.happenedDays,
        readingDays: habit.observedDays,
        observations: habit.observations,
        experiment:
          habit.polarity === "bad" && !UNSAFE_IDEA.test(habit.label)
            ? ideaForHabit(habit.habit, habit.label, habit.observations[0].quote, habit.observations[0].match)
            : "",
      });
    }
  }
  return out;
}
