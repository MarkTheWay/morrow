import { useSyncExternalStore } from "react";
import { loadData, loadDraft, resetAll, saveData, storageSnapshot } from "../lib/storage";
import type {
  AppData,
  Draft,
  Entry,
  Focus,
  Observation,
  Proposal,
  SealSource,
  Subscription,
  TradeTest,
} from "../lib/types";
import { emptyAppData } from "../lib/types";
import { makeSampleData } from "../lib/sample";
import { addDays, isDateKey, todayKey } from "../lib/dates";
import { isSampleRoute } from "../lib/route";
import { logEvent } from "../lib/log";

export interface StoreSnapshot {
  ready: boolean;
  data: AppData;
  unknownRaw: string | null;
  conflict: boolean;
  storageError: string | null;
  /** The day the clock closed while the app was open, shown once as a notice. */
  closedAtMidnight: string | null;
}

let snapshot: StoreSnapshot = {
  ready: false,
  data: emptyAppData(),
  unknownRaw: null,
  conflict: false,
  storageError: null,
  closedAtMidnight: null,
};

let sampleSnapshot: StoreSnapshot | null = null;

/**
 * The exact string this tab last wrote. A storage event from another tab can
 * only be recognised by comparing against this value, not against the store,
 * which already contains the other tab's write by the time the event fires.
 */
let lastWritten: string | null = null;

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function setSnapshot(next: StoreSnapshot): void {
  snapshot = next;
  emit();
}

function ensureSample(): StoreSnapshot {
  if (!sampleSnapshot) {
    sampleSnapshot = {
      ready: true,
      data: makeSampleData(todayKey()),
      unknownRaw: null,
      conflict: false,
      storageError: null,
      closedAtMidnight: null,
    };
  }
  return sampleSnapshot;
}

function persist(data: AppData): StoreSnapshot {
  const result = saveData(data);
  if (!result.ok) logEvent("error", "storage.write.failed", result.reason);
  else lastWritten = storageSnapshot();
  return {
    ...snapshot,
    data,
    ready: true,
    storageError: result.ok
      ? null
      : result.reason === "quota"
        ? "The browser store is full. Export a copy now, then remove an old entry. Nothing was silently dropped."
        : "This browser would not save the change. Export a copy now and check that storage is allowed.",
  };
}

function sealAt(date: string, by: SealSource, now: string): string {
  if (by === "midnight") {
    const local = new Date(`${date}T23:59:59`);
    return Number.isNaN(local.getTime()) ? now : local.toISOString();
  }
  return now;
}

export function initStore(): void {
  if (snapshot.ready) return;
  const loaded = loadData();
  if (loaded.kind === "unknown") {
    setSnapshot({ ...snapshot, ready: true, unknownRaw: loaded.raw });
    return;
  }
  setSnapshot({ ...snapshot, ready: true, data: loaded.data });
  lastWritten = storageSnapshot();
  sealPastEntries();
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => {
      if (event.key === "morrow.v1" && event.newValue && event.newValue !== lastWritten) {
        setSnapshot({ ...snapshot, conflict: true });
      }
    });
  }
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): StoreSnapshot {
  return snapshot;
}

export function getSampleSnapshot(): StoreSnapshot {
  return ensureSample();
}

export function useMorrow(): StoreSnapshot {
  const sample = isSampleRoute();
  const read = sample ? getSampleSnapshot : getSnapshot;
  return useSyncExternalStore(subscribe, read, read);
}

function mutate(change: (data: AppData) => AppData): void {
  if (isSampleRoute()) {
    const current = ensureSample();
    sampleSnapshot = { ...current, data: change(structuredClone(current.data)) };
    emit();
    return;
  }
  if (!snapshot.ready || snapshot.unknownRaw) return;
  if (snapshot.conflict) {
    // Keep the person's edits in memory while the conflict banner is open.
    // Nothing goes to storage until they choose which copy wins.
    setSnapshot({ ...snapshot, data: change(structuredClone(snapshot.data)) });
    return;
  }
  const next = change(structuredClone(snapshot.data));
  setSnapshot(persist(next));
}

export function dismissConflict(): void {
  if (!snapshot.conflict) return;
  const result = saveData(snapshot.data);
  if (result.ok) lastWritten = storageSnapshot();
  setSnapshot({
    ...snapshot,
    conflict: false,
    storageError: result.ok
      ? snapshot.storageError
      : "This browser would not save the change. Export a copy now and check that storage is allowed.",
  });
  if (result.ok) logEvent("info", "storage.conflict.kept");
}

export function reloadFromStorage(): void {
  const loaded = loadData();
  if (loaded.kind === "ok" || loaded.kind === "empty") {
    lastWritten = storageSnapshot();
    setSnapshot({ ...snapshot, data: loaded.data, conflict: false, storageError: null, ready: true });
  }
}

export function completeOnboarding(input: { name: string; birthYear: number | null }): void {
  const now = new Date().toISOString();
  mutate((data) => ({
    ...data,
    profile: {
      ...data.profile,
      name: input.name.trim(),
      birthYear: input.birthYear,
      onboardingCompletedAt: now,
      createdAt: data.profile.createdAt || now,
    },
  }));
}

export function saveProfile(input: { name: string; birthYear: number | null }): void {
  mutate((data) => ({
    ...data,
    profile: { ...data.profile, name: input.name.trim(), birthYear: input.birthYear },
  }));
}

/**
 * One target at a time. Choosing another replaces the old note; the journal
 * itself is untouched. The replacement is capped here as well as at the AI
 * boundary, so a stored target can never grow without limit.
 */
export function setFocus(input: Focus): void {
  const habit = input.habit.trim().slice(0, 60);
  const replacement = input.replacement.trim().slice(0, 80);
  if (!habit || !replacement || !isDateKey(input.startDate)) return;
  const focus: Focus = {
    habit,
    label: input.label.trim().slice(0, 40) || habit.slice(0, 40),
    replacement,
    startDate: input.startDate,
    createdAt: input.createdAt,
    sample: input.sample,
  };
  mutate((data) => ({ ...data, focus }));
  logEvent("info", "focus.set");
}

export function releaseFocus(): void {
  mutate((data) => (data.focus ? { ...data, focus: null } : data));
  logEvent("info", "focus.released");
}

export function setCountry(country: AppData["safety"]["country"]): void {
  mutate((data) => ({ ...data, safety: { ...data.safety, country } }));
}

export function saveEntry(input: { date: string; text: string }): void {
  const now = new Date().toISOString();
  mutate((data) => {
    const existing = data.entries.find((e) => e.date === input.date);
    if (existing?.sealedAt) return data;
    if (!existing) {
      const entry: Entry = {
        id: input.date,
        date: input.date,
        text: input.text,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        safetyTier: "none",
        safetySaved: false,
        savedAt: null,
        sealedAt: null,
        sealedBy: null,
        sample: false,
      };
      return { ...data, entries: [...data.entries, entry] };
    }
    const changed = existing.text !== input.text;
    const updated: Entry = {
      ...existing,
      text: input.text,
      updatedAt: now,
      revision: changed ? existing.revision + 1 : existing.revision,
      safetyTier: changed ? "none" : existing.safetyTier,
      safetySaved: changed ? false : existing.safetySaved,
    };
    return {
      ...data,
      entries: data.entries.map((e) => (e.id === existing.id ? updated : e)),
    };
  });
}

function observationsFromProposals(input: {
  date: string;
  entryId: string;
  revision: number;
  proposals: Proposal[];
  now: string;
  sample: boolean;
}): Observation[] {
  return input.proposals.map((p, index) => ({
    id: `${input.date}-${p.habit}-${index}-${Date.now()}`,
    entryId: input.entryId,
    date: input.date,
    habit: p.habit,
    label: p.label.slice(0, 40),
    polarity: p.polarity,
    quote: p.quote,
    match: p.match.slice(0, 400),
    sentenceIndex: p.sentenceIndex,
    entryRevision: input.revision,
    source: p.source,
    domains: p.domains,
    unit: p.unit.slice(0, 40),
    replacement: p.replacement.slice(0, 80),
    createdAt: input.now,
    sample: input.sample,
  }));
}

/**
 * Saves the reading without closing the page. The page stays editable until
 * midnight; the clock is the only thing that makes a day permanent.
 */
export function saveReading(input: {
  date: string;
  text: string;
  proposals: Proposal[];
}): void {
  const now = new Date().toISOString();
  mutate((data) => {
    const existing = data.entries.find((e) => e.date === input.date);
    if (existing?.sealedAt) return data;
    const changed = existing ? existing.text !== input.text : false;
    const entry: Entry = existing
      ? {
          ...existing,
          text: input.text,
          updatedAt: now,
          revision: changed ? existing.revision + 1 : existing.revision,
          savedAt: now,
        }
      : {
          id: input.date,
          date: input.date,
          text: input.text,
          createdAt: now,
          updatedAt: now,
          revision: 1,
          safetyTier: "none",
          safetySaved: false,
          savedAt: now,
          sealedAt: null,
          sealedBy: null,
          sample: false,
        };
    const observations = observationsFromProposals({
      date: input.date,
      entryId: entry.id,
      revision: entry.revision,
      proposals: input.proposals,
      now,
      sample: entry.sample,
    });
    return {
      ...data,
      entries: existing ? data.entries.map((e) => (e.id === entry.id ? entry : e)) : [...data.entries, entry],
      observations: [...data.observations.filter((o) => o.entryId !== entry.id), ...observations],
    };
  });
}

/**
 * Seals the day immediately. This is the safety stop's path; the ordinary
 * day is sealed by the clock at midnight.
 */
export function sealDay(input: {
  date: string;
  text: string;
  proposals: Proposal[];
  by: SealSource;
}): void {
  const now = new Date().toISOString();
  mutate((data) => {
    const existing = data.entries.find((e) => e.date === input.date);
    if (existing?.sealedAt) return data;
    const entry: Entry = existing
      ? {
          ...existing,
          text: input.text,
          updatedAt: now,
          revision: existing.text !== input.text ? existing.revision + 1 : existing.revision,
          savedAt: existing.savedAt ?? now,
          sealedAt: sealAt(input.date, input.by, now),
          sealedBy: input.by,
        }
      : {
          id: input.date,
          date: input.date,
          text: input.text,
          createdAt: now,
          updatedAt: now,
          revision: 1,
          safetyTier: "none",
          safetySaved: false,
          savedAt: now,
          sealedAt: sealAt(input.date, input.by, now),
          sealedBy: input.by,
          sample: false,
        };
    const observations = observationsFromProposals({
      date: input.date,
      entryId: entry.id,
      revision: entry.revision,
      proposals: input.proposals,
      now,
      sample: entry.sample,
    });
    return {
      ...data,
      entries: existing ? data.entries.map((e) => (e.id === entry.id ? entry : e)) : [...data.entries, entry],
      observations: [...data.observations.filter((o) => o.entryId !== entry.id), ...observations],
    };
  });
}

/**
 * The clock closes a day with the newest words it can trust. A reading is
 * stored against the exact text it read, so a draft may replace the text only
 * when no reading was saved. Otherwise the saved quote would point at words
 * that changed after the reading.
 */
export function textAtMidnight(entry: Entry, draft: Draft | null): string {
  if (entry.savedAt !== null) return entry.text;
  if (draft && draft.date === entry.date && draft.text.trim()) return draft.text;
  return entry.text;
}

/** The clock closes every unsealed day before today. It adds no habits. */
export function sealPastEntries(today = todayKey()): void {
  if (isSampleRoute()) return;
  if (!snapshot.ready || snapshot.unknownRaw) return;

  const draft = loadDraft();
  const yesterday = addDays(today, -1);
  const openPast = snapshot.data.entries.filter((entry) => entry.date < today && !entry.sealedAt);
  const hasEntryForDraft = snapshot.data.entries.some((entry) => entry.date === yesterday);
  const draftForNewDay =
    draft && draft.date === yesterday && draft.text.trim() && !hasEntryForDraft ? draft : null;
  if (openPast.length === 0 && !draftForNewDay) return;

  const now = new Date().toISOString();
  mutate((data) => {
    const entries = data.entries.map((entry) => {
      if (entry.date >= today || entry.sealedAt) return entry;
      // The last autosave can be up to a moment behind the keyboard. Use the
      // draft only when no reading is stored, so a sealed quote never points
      // at words that changed after the reading.
      const fresher = textAtMidnight(entry, draft);
      return {
        ...entry,
        text: fresher,
        updatedAt: fresher === entry.text ? entry.updatedAt : now,
        revision: fresher === entry.text ? entry.revision : entry.revision + 1,
        sealedAt: sealAt(entry.date, "midnight", now),
        sealedBy: "midnight" as const,
      };
    });

    if (draftForNewDay) {
      entries.push({
        id: draftForNewDay.date,
        date: draftForNewDay.date,
        text: draftForNewDay.text,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        safetyTier: "none",
        safetySaved: false,
        savedAt: null,
        sealedAt: sealAt(draftForNewDay.date, "midnight", now),
        sealedBy: "midnight",
        sample: false,
      });
    }

    return { ...data, entries };
  });
  if (snapshot.ready) setSnapshot({ ...snapshot, closedAtMidnight: yesterday });
  logEvent("info", "day.sealed.midnight");
}

export function dismissMidnightNotice(): void {
  if (!snapshot.closedAtMidnight) return;
  setSnapshot({ ...snapshot, closedAtMidnight: null });
}

/** Safety first: the day closes without a reading and the future pauses. */
export function saveWithoutAnalysis(input: { date: string; text: string; tier: Entry["safetyTier"] }): void {
  const now = new Date().toISOString();
  mutate((data) => {
    const existing = data.entries.find((e) => e.date === input.date);
    if (existing?.sealedAt) return data;
    const entry: Entry = existing
      ? {
          ...existing,
          text: input.text,
          updatedAt: now,
          revision: existing.revision + 1,
          safetyTier: input.tier,
          safetySaved: true,
          savedAt: existing.savedAt ?? now,
          sealedAt: sealAt(input.date, "you", now),
          sealedBy: "you",
        }
      : {
          id: input.date,
          date: input.date,
          text: input.text,
          createdAt: now,
          updatedAt: now,
          revision: 1,
          safetyTier: input.tier,
          safetySaved: true,
          savedAt: now,
          sealedAt: sealAt(input.date, "you", now),
          sealedBy: "you",
          sample: false,
        };
    return {
      ...data,
      entries: existing ? data.entries.map((e) => (e.id === entry.id ? entry : e)) : [...data.entries, entry],
      observations: data.observations.filter((o) => o.entryId !== entry.id),
      safety:
        input.tier === "high"
          ? { ...data.safety, futurePaused: true, pausedAt: now, resumeAt: null }
          : data.safety,
    };
  });
}

export function pauseFuture(): void {
  const now = new Date().toISOString();
  mutate((data) => ({ ...data, safety: { ...data.safety, futurePaused: true, pausedAt: now, resumeAt: null } }));
}

export function resumeFuture(): void {
  const now = new Date().toISOString();
  mutate((data) => ({ ...data, safety: { ...data.safety, futurePaused: false, resumeAt: now } }));
}

export function setSubscription(subscription: Subscription | null): void {
  mutate((data) => ({ ...data, subscription }));
}

export function addTest(test: TradeTest): void {
  mutate((data) => ({
    ...data,
    tests: [
      ...data.tests.map((t) => (t.status === "active" ? { ...t, status: "stopped" as const } : t)),
      test,
    ],
  }));
}

export function updateTest(id: string, patch: Partial<TradeTest>): void {
  mutate((data) => ({
    ...data,
    tests: data.tests.map((t) => (t.id === id ? { ...t, ...patch } : t)),
  }));
}

export function deleteEverything(): void {
  if (isSampleRoute()) {
    sampleSnapshot = {
      ready: true,
      data: emptyAppData(),
      unknownRaw: null,
      conflict: false,
      storageError: null,
      closedAtMidnight: null,
    };
    emit();
    return;
  }
  resetAll();
  logEvent("info", "storage.cleared");
  lastWritten = null;
  setSnapshot({
    ready: true,
    data: emptyAppData(),
    unknownRaw: null,
    conflict: false,
    storageError: null,
    closedAtMidnight: null,
  });
}

export function recordMood(mood: import("../lib/types").Mood | null) {
  mutate(data => {
    const moods = { ...data.moods };
    if (mood) moods[todayKey()] = mood;
    else delete moods[todayKey()];
    return { ...data, moods };
  });
}

export function updateWeek(action: "check" | "again" | boolean) {
  mutate(data => {
    const f = data.focus;
    if (!f) return data;
    const today = todayKey();
    const done = new Set(f.completed);
    if (action === "check" && today >= f.startDate && today < addDays(f.startDate, 7)) {
      if (done.has(today)) done.delete(today);
      else done.add(today);
      f.completed = [...done];
    } else if (action === "again" && typeof f.enjoyed === "boolean") {
      f.startDate = today;
      f.completed = [];
      delete f.enjoyed;
    } else if (typeof action === "boolean") f.enjoyed = action;
    return data;
  });
}
