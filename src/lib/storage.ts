import { emptyAppData, MOODS, type Mood } from "./types";
import type { AppData, Draft, Entry, Focus, Observation, Polarity } from "./types";
import { addDays, isDateKey } from "./dates";
import { normalizeDomains, unitForLabel } from "./domains";

import { journalKey } from "./account";

export const KEYS = {
  get data() { return journalKey("morrow.v1"); },
  get draft() { return journalKey("morrow.draft.v1"); },
  get sample() { return journalKey("morrow.sample.v1"); },
} as const;

export type LoadResult =
  | { kind: "ok"; data: AppData }
  | { kind: "empty"; data: AppData }
  | { kind: "unknown"; raw: string };

type Loose = Record<string, unknown>;

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function normalizeEntry(raw: Loose): Entry | null {
  const date = text(raw.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const now = new Date().toISOString();
  const sealedAt =
    typeof raw.sealedAt === "string"
      ? raw.sealedAt
      : typeof raw.confirmedAt === "string"
        ? raw.confirmedAt
        : null;
  const sealedBy = raw.sealedBy === "midnight" || raw.sealedBy === "you" ? raw.sealedBy : sealedAt ? "you" : null;
  const savedAt =
    typeof raw.savedAt === "string" && !Number.isNaN(new Date(raw.savedAt).getTime())
      ? raw.savedAt
      : raw.savedAt === null ? null : sealedAt;
  return {
    id: text(raw.id, date),
    date,
    text: text(raw.text),
    createdAt: text(raw.createdAt, now),
    updatedAt: text(raw.updatedAt, now),
    revision: typeof raw.revision === "number" ? raw.revision : 1,
    safetyTier: raw.safetyTier === "high" || raw.safetyTier === "ambiguous" ? raw.safetyTier : "none",
    safetySaved: raw.safetySaved === true,
    savedAt,
    sealedAt,
    sealedBy,
    sample: raw.sample === true,
  };
}

function normalizePolarity(raw: Loose): Polarity {
  if (raw.polarity === "bad") return "bad";
  if (raw.polarity === "good") return "good";
  return raw.habit === "alcohol" ? "bad" : "good";
}

function normalizeObservation(raw: Loose): Observation | null {
  // The old model stored explicit "didn't do it" rows. The new model counts
  // occurrences only, so those rows are dropped rather than misread.
  if (raw.happened === false) return null;
  const date = text(raw.date);
  const habit = text(raw.habit);
  const quote = text(raw.quote);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !habit || !quote) return null;
  const now = new Date().toISOString();
  const label = text(raw.label, habit);
  return {
    id: text(raw.id, `${date}-${habit}`),
    entryId: text(raw.entryId, date),
    date,
    habit,
    label,
    polarity: normalizePolarity(raw),
    quote,
    match: text(raw.match, quote),
    sentenceIndex: typeof raw.sentenceIndex === "number" ? raw.sentenceIndex : 0,
    entryRevision: typeof raw.entryRevision === "number" ? raw.entryRevision : 1,
    source: raw.source === "ai" || raw.source === "manual" ? raw.source : "pattern",
    domains: normalizeDomains(raw.domains, habit, label),
    unit:
      typeof raw.unit === "string" && raw.unit.trim()
        ? raw.unit.trim().slice(0, 40)
        : unitForLabel(label),
    replacement: typeof raw.replacement === "string" ? raw.replacement.trim().slice(0, 80) : "",
    createdAt: text(raw.createdAt, text(raw.confirmedAt, now)),
    sample: raw.sample === true,
  };
}

function normalizeProfile(raw: unknown): AppData["profile"] {
  const base = emptyAppData().profile;
  if (!raw || typeof raw !== "object") return base;
  const value = raw as Loose;
  const name = text(value.name).slice(0, 60);
  const year = value.birthYear;
  const birthYear =
    typeof year === "number" && Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear()
      ? year
      : null;
  const onboardingCompletedAt =
    typeof value.onboardingCompletedAt === "string" &&
    !Number.isNaN(new Date(value.onboardingCompletedAt).getTime())
      ? value.onboardingCompletedAt
      : null;
  const createdAt =
    typeof value.createdAt === "string" && !Number.isNaN(new Date(value.createdAt).getTime())
      ? value.createdAt
      : base.createdAt;
  return { name, birthYear, onboardingCompletedAt, createdAt };
}

function normalizeSubscription(raw: unknown): AppData["subscription"] {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Loose;
  if (value.plan !== "monthly" && value.plan !== "yearly") return null;
  if (
    typeof value.start !== "string" ||
    typeof value.end !== "string" ||
    Number.isNaN(new Date(value.start).getTime()) ||
    Number.isNaN(new Date(value.end).getTime())
  ) {
    return null;
  }
  return { plan: value.plan, start: value.start, end: value.end, demo: true };
}

function normalizeFocus(raw: unknown): Focus | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Loose;
  const habit = text(value.habit).trim().slice(0, 60);
  const replacement = text(value.replacement).trim().slice(0, 80);
  const startDate = text(value.startDate);
  if (!habit || !replacement || !isDateKey(startDate)) return null;
  const now = new Date().toISOString();
  const createdAt =
    typeof value.createdAt === "string" && !Number.isNaN(new Date(value.createdAt).getTime())
      ? value.createdAt
      : now;
  return {
    habit,
    label: text(value.label, habit).trim().slice(0, 40) || habit.slice(0, 40),
    replacement,
    ...(Array.isArray(value.completed) ? { completed: [...new Set(value.completed.filter((d): d is string =>
      typeof d === "string" && isDateKey(d) && d >= startDate && d < addDays(startDate, 7)))] } : {}),
    ...(typeof value.enjoyed === "boolean" ? { enjoyed: value.enjoyed } : {}),
    startDate,
    createdAt,
    sample: value.sample === true,
  };
}

export function normalizeData(input: unknown): AppData | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Loose;
  if (raw.schemaVersion !== 1) return null;
  const base = emptyAppData();
  const entries = Array.isArray(raw.entries)
    ? raw.entries.map((item) => normalizeEntry(item as Loose)).filter((item): item is Entry => item !== null)
    : [];
  const observations = Array.isArray(raw.observations)
    ? raw.observations
        .map((item) => normalizeObservation(item as Loose))
        .filter((item): item is Observation => item !== null)
    : [];
  return {
    schemaVersion: 1,
    profile: normalizeProfile(raw.profile),
    entries,
    observations,
    tests: Array.isArray(raw.tests) ? (raw.tests as AppData["tests"]) : [],
    subscription: normalizeSubscription(raw.subscription),
    safety: raw.safety ? { ...base.safety, ...(raw.safety as object) } : base.safety,
    moods: Object.fromEntries(Object.entries((raw.moods ?? {}) as Loose)
      .filter(([date, mood]) => isDateKey(date) && MOODS.includes(mood as Mood))) as Record<string, Mood>,
    focus: normalizeFocus(raw.focus),
    // Older stores may carry settings.aiEnabled. The reader is always on now,
    // so the flag is deliberately ignored rather than allowed to turn it off.
  };
}

export function loadData(): LoadResult {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEYS.data);
  } catch {
    return { kind: "empty", data: emptyAppData() };
  }
  if (!raw) return { kind: "empty", data: emptyAppData() };
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.schemaVersion !== 1) return { kind: "unknown", raw };
    const data = normalizeData(parsed);
    if (!data) return { kind: "unknown", raw };
    return { kind: "ok", data };
  } catch {
    return { kind: "unknown", raw };
  }
}

export type SaveResult = { ok: true } | { ok: false; reason: "quota" | "unavailable" };

export function saveData(data: AppData): SaveResult {
  try {
    localStorage.setItem(KEYS.data, JSON.stringify(data));
    return { ok: true };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    return { ok: false, reason: name === "QuotaExceededError" ? "quota" : "unavailable" };
  }
}

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(KEYS.draft);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.date !== "string" || typeof parsed?.text !== "string") return null;
    return {
      date: parsed.date,
      text: parsed.text,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): SaveResult {
  try {
    localStorage.setItem(KEYS.draft, JSON.stringify(draft));
    return { ok: true };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    return { ok: false, reason: name === "QuotaExceededError" ? "quota" : "unavailable" };
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(KEYS.draft);
  } catch {
    // A missing draft is not an error.
  }
}

export function loadSample(): AppData | null {
  try {
    const raw = localStorage.getItem(KEYS.sample);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeData(parsed);
  } catch {
    return null;
  }
}

export function saveSample(data: AppData): void {
  try {
    localStorage.setItem(KEYS.sample, JSON.stringify(data));
  } catch {
    // Sample mode is disposable; a quota failure never blocks the real journal.
  }
}

export function resetAll(): void {
  try {
    const keys = [...Object.values(KEYS), journalKey("morrow.guide.v1")];
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // The screen still resets in memory; a blocked storage is reported separately.
  }
}

export function storageSnapshot(): string {
  try {
    return localStorage.getItem(KEYS.data) ?? "";
  } catch {
    return "";
  }
}
