import type { EvidenceSummary, HabitEvidence } from "./frequency";
import type { DomainId, Observation, Polarity } from "./types";

/**
 * The seven parts of a life the future screen reads. A domain is a place a
 * habit lands, never a diagnosis and never a score. The order here is the
 * order of the field and the pills.
 */
export interface DomainDef {
  id: DomainId;
  label: string;
  short: string;
  blurb: string;
  keywords: RegExp;
}

export const DOMAINS: DomainDef[] = [
  {
    id: "health",
    label: "Health",
    short: "Health",
    blurb: "Movement, food, sleep, the body's upkeep.",
    keywords:
      /\b(?:walk|walked|walking|run|running|ran|gym|workout|exercise|stretch|yoga|swim|swam|cycl|hike|food|meal|cook|cooked|cooking|eat|ate|drink|drank|alcohol|smok|sleep|slept|bed|rest|water|body|health)\b/i,
  },
  {
    id: "energy",
    label: "Energy",
    short: "Energy",
    blurb: "Rest, stimulation, the pace you keep.",
    keywords:
      /\b(?:sleep|slept|bed|night|late|tired|rest|energy|coffee|caffeine|scroll|phone|screen|morning|early|awake)\b/i,
  },
  {
    id: "mind",
    label: "Mind",
    short: "Mind",
    blurb: "Attention, learning, what you feed it.",
    keywords:
      /\b(?:read|reading|book|learn|study|studied|write|writing|journal|meditat|breath|focus|scroll|phone|screen|attention|mind|thought)\b/i,
  },
  {
    id: "money",
    label: "Money",
    short: "Money",
    blurb: "What you spend, save and bring home.",
    keywords:
      /\b(?:spend|spent|buy|bought|shopping|shop|save|saved|saving|budget|debt|money|drink|drank|alcohol|beer|wine|cook|cooked|meal|rent|bill)\b/i,
  },
  {
    id: "work",
    label: "Work",
    short: "Work",
    blurb: "Focus, deadlines, the work you do.",
    keywords:
      /\b(?:work|worked|working|office|deadline|meeting|project|procrastinat|put (?:it|things) off|late|career|job)\b/i,
  },
  {
    id: "relationships",
    label: "Relationships",
    short: "People",
    blurb: "The people you keep close.",
    keywords:
      /\b(?:call|called|phone|text|texted|message|messaged|friend|family|sister|brother|mother|father|mum|mom|dad|partner|wife|husband|date|visit|visited|talk|talked|people|relationship)\b/i,
  },
  {
    id: "home",
    label: "Home",
    short: "Home",
    blurb: "The room you return to.",
    keywords:
      /\b(?:clean|cleaned|tidy|tidied|laundry|dish|dishes|cook|cooked|cooking|home|garden|plant|repair|fixed|room|house)\b/i,
  },
];

export const DOMAIN_IDS = DOMAINS.map((domain) => domain.id);

const DOMAIN_BY_ID = new Map(DOMAINS.map((domain) => [domain.id, domain]));

export function domainDef(id: DomainId): DomainDef {
  return DOMAIN_BY_ID.get(id) ?? DOMAINS[0];
}

export function isDomainId(value: unknown): value is DomainId {
  return typeof value === "string" && DOMAIN_IDS.includes(value as DomainId);
}

/** Known reader habits get a deliberate home; new habits fall back to words. */
const DOMAIN_PRIORITY: Record<string, DomainId[]> = {
  no_alcohol: ["health", "money"],
  morning_walk: ["health", "energy"],
  exercise: ["health", "energy"],
  reading: ["mind"],
  cooking: ["home", "money"],
  meditation: ["mind"],
  reaching_out: ["relationships"],
  early_night: ["energy", "health"],
  drinking: ["health", "money"],
  smoking: ["health"],
  scrolling: ["mind", "energy"],
  late_night: ["energy", "health"],
  skipped_movement: ["health"],
  procrastination: ["work", "mind"],
  working_late: ["work", "energy"],
};

const UNIT_BY_KEY: Record<string, string> = {
  no_alcohol: "alcohol-free days",
  morning_walk: "morning walks",
  exercise: "exercise sessions",
  reading: "reading sessions",
  cooking: "home-cooked meals",
  meditation: "meditation sessions",
  reaching_out: "check-ins",
  early_night: "early nights",
  drinking: "drinks",
  smoking: "cigarettes",
  scrolling: "scrolling evenings",
  late_night: "late nights",
  skipped_movement: "days without movement",
  procrastination: "days of putting things off",
  working_late: "late work evenings",
};

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function labelKey(label: string): string {
  return normalizeKey(label);
}

export function domainsForHabit(habit: string, label = ""): DomainId[] {
  const key = normalizeKey(habit);
  const byKey = DOMAIN_PRIORITY[key];
  if (byKey) return [...byKey];
  const byLabel = DOMAIN_PRIORITY[labelKey(label)];
  if (byLabel) return [...byLabel];

  const text = `${habit} ${label}`;
  const found: DomainId[] = [];
  for (const domain of DOMAINS) {
    if (domain.keywords.test(text)) found.push(domain.id);
    if (found.length >= 2) break;
  }
  return found;
}

export function unitForLabel(label: string): string {
  const key = labelKey(label);
  const known = UNIT_BY_KEY[key];
  if (known) return known;
  // A label is not a noun the app can safely pluralize. "Walked after lunch"
  // must never become "lunchs", and "Slept at 2 in the morning" must never
  // become "morning sessions" from the last three letters. Known labels keep
  // their own unit above; an unknown one counts in plain days.
  return "days";
}

export function unitForHabit(habit: string, label: string): string {
  const key = normalizeKey(habit);
  return UNIT_BY_KEY[key] ?? unitForLabel(label);
}

export function normalizeDomains(value: unknown, habit: string, label: string): DomainId[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,\s]+/) : [];
  const seen = new Set<DomainId>();
  for (const item of raw) {
    if (isDomainId(item)) seen.add(item);
    if (seen.size >= 2) break;
  }
  if (seen.size) return [...seen];
  return domainsForHabit(habit, label);
}

export type DomainDirection = "lifting" | "holding" | "slipping" | "quiet";

export interface DomainHabitView {
  habit: string;
  label: string;
  polarity: Polarity;
  unit: string;
  happenedDays: number;
  ratePerWeek: number;
  observations: Observation[];
}

export interface DomainHorizon {
  label: string;
  weeks: number;
  copy: string;
}

export interface DomainView {
  id: DomainId;
  label: string;
  short: string;
  blurb: string;
  direction: DomainDirection;
  directionLabel: string;
  directionCopy: string;
  goodDays: number;
  badDays: number;
  activeDays: number;
  badOnlyDays: number;
  readingDays: number;
  /** The share of reading days with a good habit, or null when the shape waits. */
  currentShare: number | null;
  /** The share if bad-only days became good, or null when the shape waits. */
  potentialShare: number | null;
  evidenceCopy: string;
  habits: DomainHabitView[];
  horizons: DomainHorizon[];
  slope: number;
}

export const DOMAIN_HORIZONS = [
  { label: "1 month", weeks: 4.345 },
  { label: "3 months", weeks: 13.04 },
  { label: "6 months", weeks: 26.09 },
  { label: "12 months", weeks: 52.18 },
] as const;

const DIRECTION_LABEL: Record<DomainDirection, string> = {
  lifting: "More Good habits",
  holding: "A similar mix",
  slipping: "More Bad habits",
  quiet: "Still gathering days",
};

const DIRECTION_COPY: Record<DomainDirection, string> = {
  lifting: "More Good-labeled habits appeared in the recent days you saved. This describes the notes, not a result in your life.",
  holding: "The mix of Good and Bad habits looks similar in the days you saved. This is a description, not a prediction.",
  slipping: "More Bad-labeled habits appeared in the recent days you saved. This describes the notes, not a judgment about you.",
  quiet: "There are not enough saved days to describe a pattern yet.",
};

function plural(count: number, one: string, many = `${one}s`): string {
  return count === 1 ? one : many;
}

function domainHabit(habit: HabitEvidence): DomainHabitView {
  return {
    habit: habit.habit,
    label: habit.label,
    polarity: habit.polarity,
    unit: habit.unit,
    happenedDays: habit.happenedDays,
    ratePerWeek: habit.rate * 7,
    observations: habit.observations,
  };
}

function sortHabits(habits: DomainHabitView[]): DomainHabitView[] {
  return habits.sort((a, b) => {
    if (a.polarity !== b.polarity) return a.polarity === "good" ? -1 : 1;
    if (a.happenedDays !== b.happenedDays) return b.happenedDays - a.happenedDays;
    return a.label.localeCompare(b.label);
  });
}

function horizonCopy(habits: DomainHabitView[], weeks: number): string {
  const good = habits.find((habit) => habit.polarity === "good" && habit.happenedDays > 0);
  const bad = habits.find((habit) => habit.polarity === "bad" && habit.happenedDays > 0);
  const count = (habit: DomainHabitView | undefined) =>
    habit ? Math.max(0, Math.round(habit.ratePerWeek * weeks)) : 0;
  const goodCount = count(good);
  const badCount = count(bad);

  if (goodCount >= 1 && badCount >= 1 && good && bad) {
    return `If the recent pattern repeated, around ${goodCount} more ${good.unit} and ${badCount} more ${bad.unit} could appear in your notes.`;
  }
  if (goodCount >= 1 && good) return `About ${goodCount} more ${good.unit}.`;
  if (badCount >= 1 && bad) return `About ${badCount} more ${bad.unit}.`;
  if (good || bad) return "Too few to count yet.";
  return "No clear habit here yet.";
}

function directionFor(
  domainHabits: DomainHabitView[],
  readingDays: number,
  window: string[],
): {
  direction: DomainDirection;
  goodDays: number;
  badDays: number;
  activeDays: number;
  badOnlyDays: number;
  slope: number;
} {
  const recentDates = new Set(window.slice(-7));
  const earlierDates = new Set(window.slice(0, -7));
  const good = new Set<string>();
  const bad = new Set<string>();
  const goodRecent = new Set<string>();
  const badRecent = new Set<string>();
  const goodEarlier = new Set<string>();
  const badEarlier = new Set<string>();

  for (const habit of domainHabits) {
    for (const obs of habit.observations) {
      const target = habit.polarity === "good" ? good : bad;
      target.add(obs.date);
      if (recentDates.has(obs.date)) {
        (habit.polarity === "good" ? goodRecent : badRecent).add(obs.date);
      } else if (earlierDates.has(obs.date)) {
        (habit.polarity === "good" ? goodEarlier : badEarlier).add(obs.date);
      }
    }
  }

  const goodDays = good.size;
  const badDays = bad.size;
  const activeDays = new Set([...good, ...bad]).size;
  const badOnlyDays = [...bad].filter((date) => !good.has(date)).length;
  const total = goodDays + badDays;
  const slope = total ? (goodDays - badDays) / total : 0;

  if (readingDays < 3 || total === 0) {
    return { direction: "quiet", goodDays, badDays, activeDays, badOnlyDays, slope };
  }

  const recent = goodRecent.size - badRecent.size;
  const earlier = (goodEarlier.size - badEarlier.size) / 2;
  const change = recent - earlier;
  const direction: DomainDirection = change >= 1 ? "lifting" : change <= -1 ? "slipping" : "holding";
  return { direction, goodDays, badDays, activeDays, badOnlyDays, slope };
}

export function buildDomainViews(evidence: EvidenceSummary): DomainView[] {
  return DOMAINS.map((def) => {
    const domainHabits = sortHabits(
      evidence.habits.filter((habit) => habit.domains.includes(def.id)).map(domainHabit),
    );
    const { direction, goodDays, badDays, activeDays, badOnlyDays, slope } = directionFor(
      domainHabits,
      evidence.readingDays,
      evidence.window,
    );
    const evidenceCopy = domainHabits.length
      ? `${goodDays} good ${plural(goodDays, "day")} and ${badDays} bad ${plural(badDays, "day")} across ${evidence.readingDays} reading ${plural(evidence.readingDays, "day")}.`
      : "No habit has landed here yet.";
    // The shape needs a few days before it can be drawn. One day is a lens,
    // not a direction; a shape made from it would be false precision.
    const shapeReady = evidence.readingDays >= 3 && activeDays > 0;
    const currentShare = shapeReady ? Math.min(1, goodDays / evidence.readingDays) : null;
    const potentialShare = shapeReady ? Math.min(1, activeDays / evidence.readingDays) : null;

    return {
      id: def.id,
      label: def.label,
      short: def.short,
      blurb: def.blurb,
      direction,
      directionLabel: DIRECTION_LABEL[direction],
      directionCopy: DIRECTION_COPY[direction],
      goodDays,
      badDays,
      activeDays,
      badOnlyDays,
      readingDays: evidence.readingDays,
      currentShare,
      potentialShare,
      evidenceCopy,
      habits: domainHabits,
      horizons: DOMAIN_HORIZONS.map((horizon) => ({
        label: horizon.label,
        weeks: horizon.weeks,
        copy: horizonCopy(domainHabits, horizon.weeks),
      })),
      slope,
    };
  });
}

/** A sentence for screen readers, so the radar is never only a picture. */
export function futureSummary(domains: DomainView[]): string {
  return domains
    .map((domain) => {
      const shape =
        domain.currentShare === null
          ? "shape waiting for three reading days"
          : `current ${domain.goodDays} of ${domain.readingDays} reading days, potential ${domain.activeDays} of ${domain.readingDays}`;
      return `${domain.label}: ${domain.directionLabel.toLowerCase()}. ${shape}. ${domain.directionCopy}`;
    })
    .join(" ");
}
