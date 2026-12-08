export type CountryCode = "us" | "uk" | "au" | "ca" | "in" | "all";

export type ReaderSource = "pattern" | "ai" | "manual";

export type SafetyTier = "none" | "ambiguous" | "high";

export type PlanId = "monthly" | "yearly";

/** The only two labels the product uses. A habit is never a score. */
export type Polarity = "good" | "bad";

export type SealSource = "you" | "midnight";

/**
 * The seven parts of a life the future screen reads. They are directions,
 * not diagnoses: every line is an occurrence of a habit the writer named.
 */
export type DomainId =
  | "health"
  | "energy"
  | "mind"
  | "money"
  | "work"
  | "relationships"
  | "home";

export interface Entry {
  id: string;
  date: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  safetyTier: SafetyTier;
  safetySaved: boolean;
  /** The last time a reading was saved. The page can still change until midnight. */
  savedAt: string | null;
  /** Set once, at midnight or by the safety stop. A sealed day can never be edited again. */
  sealedAt: string | null;
  sealedBy: SealSource | null;
  sample: boolean;
}

/**
 * One habit found in one day. An observation is an occurrence: the habit
 * appeared in the writing that day. There is no amount and no score.
 */
export interface Observation {
  id: string;
  entryId: string;
  date: string;
  habit: string;
  label: string;
  polarity: Polarity;
  quote: string;
  /** The exact words inside the quote that named the habit. */
  match: string;
  sentenceIndex: number;
  entryRevision: number;
  source: ReaderSource;
  /** The parts of life this habit touches. One or two, never a diagnosis. */
  domains: DomainId[];
  /** A plural noun phrase for arithmetic, e.g. "morning walks". */
  unit: string;
  createdAt: string;
  sample: boolean;
  /** One small optional experiment, offered for a bad habit. Not advice. */
  replacement?: string;
}

/**
 * The one experiment a person chose to try. It is a note, not a task: it has
 * no score, no streak and no end date. The field keeps its old name so stored
 * journals open without a migration.
 */
export const MOODS = ["Calm", "Happy", "Energized", "Okay", "Tired", "Sad", "Anxious", "Frustrated"] as const;
export type Mood = typeof MOODS[number];

export interface Focus {
  completed?: string[];
  enjoyed?: boolean;
  habit: string;
  label: string;
  replacement: string;
  startDate: string;
  createdAt: string;
  sample: boolean;
}

export interface Profile {
  name: string;
  birthYear: number | null;
  onboardingCompletedAt: string | null;
  createdAt: string;
}

export interface SafetyState {
  futurePaused: boolean;
  pausedAt: string | null;
  resumeAt: string | null;
  country: CountryCode;
}

export interface Subscription {
  plan: PlanId;
  start: string;
  end: string;
  demo: true;
}

export interface TestResult {
  observedDays: number;
  happenedDays: number;
  baselineRate: number;
  target: number;
  difference: number;
  low: number;
  high: number;
  enoughEvidence: boolean;
  computedAt: string;
}

export interface TradeTest {
  id: string;
  habit: string;
  label: string;
  direction: "more" | "less";
  baselineRate: number;
  target: number;
  startDate: string;
  endDate: string;
  createdAt: string;
  status: "active" | "stopped" | "kept" | "released";
  result: TestResult | null;
}

export interface AppData {
  moods?: Record<string, Mood>;
  schemaVersion: 1;
  profile: Profile;
  entries: Entry[];
  observations: Observation[];
  tests: TradeTest[];
  subscription: Subscription | null;
  safety: SafetyState;
  /** The one experiment the person chose to try. */
  focus: Focus | null;
}

export interface Draft {
  date: string;
  text: string;
  updatedAt: string;
}

/** A habit as a reader proposes it, before the day is sealed. */
export interface Proposal {
  id: string;
  habit: string;
  label: string;
  polarity: Polarity;
  quote: string;
  match: string;
  sentenceIndex: number;
  note: string;
  source: ReaderSource;
  domains: DomainId[];
  unit: string;
  /** A small better habit, offered for a bad habit. An idea, not advice. */
  replacement: string;
}

export interface ReadingResult {
  proposals: Proposal[];
  reader: "pattern" | "ai" | "ai-fallback";
  notice?: string;
}

/** What the AI boundary returns, already validated. */
export interface HabitDraft {
  key: string;
  label: string;
  polarity: Polarity;
  quote: string;
  note: string;
  domains: DomainId[];
  unit: string;
}

export const MONTHLY_CENTS = 699;
export const YEARLY_CENTS = 4900;

export function emptyAppData(now = new Date().toISOString()): AppData {
  return {
    schemaVersion: 1,
    profile: {
      name: "",
      birthYear: null,
      onboardingCompletedAt: null,
      createdAt: now,
    },
    entries: [],
    observations: [],
    tests: [],
    subscription: null,
    safety: {
      futurePaused: false,
      pausedAt: null,
      resumeAt: null,
      country: "us",
    },
    focus: null,
  };
}
