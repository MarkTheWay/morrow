import { emptyAppData } from "../src/lib/types";
import type { AppData, Entry, Observation, Polarity } from "../src/lib/types";

export function entry(date: string, text = "A written day.", overrides: Partial<Entry> = {}): Entry {
  return {
    id: date,
    date,
    text,
    createdAt: `${date}T18:00:00.000Z`,
    updatedAt: `${date}T18:00:00.000Z`,
    revision: 1,
    safetyTier: "none",
    safetySaved: false,
    savedAt: `${date}T18:00:00.000Z`,
    sealedAt: `${date}T18:00:00.000Z`,
    sealedBy: "you",
    sample: false,
    ...overrides,
  };
}

export function observation(
  date: string,
  habit: string,
  polarity: Polarity = "good",
  overrides: Partial<Observation> = {},
): Observation {
  return {
    id: `${date}-${habit}-${Math.random().toString(16).slice(2)}`,
    entryId: date,
    date,
    habit,
    label: habit,
    polarity,
    quote: `${habit} happened on ${date}.`,
    match: `${habit} happened`,
    sentenceIndex: 0,
    entryRevision: 1,
    source: "pattern",
    domains: ["health"],
    unit: "days",
    createdAt: `${date}T18:00:00.000Z`,
    sample: false,
    ...overrides,
  };
}

export function appData(patch: Partial<AppData> = {}): AppData {
  return { ...emptyAppData("2026-11-01T00:00:00.000Z"), ...patch };
}
