import { addDays, todayKey } from "./dates";
import { domainsForHabit, unitForHabit } from "./domains";
import { emptyAppData } from "./types";
import type { AppData, Entry, Observation, Polarity } from "./types";

interface ObsSeed {
  habit: string;
  label: string;
  polarity: Polarity;
  sentence: number;
}

interface DaySeed {
  offset: number;
  text: string;
  obs: ObsSeed[];
}

const WALK = { habit: "morning_walk", label: "Morning walk", polarity: "good" as const };
const READ = { habit: "reading", label: "Reading", polarity: "good" as const };
const DRY = { habit: "no_alcohol", label: "No alcohol", polarity: "good" as const };
const CALL = { habit: "reaching_out", label: "Reaching out", polarity: "good" as const };
const SCROLL = { habit: "scrolling", label: "Scrolling", polarity: "bad" as const };
const LATE = { habit: "late_night", label: "Late night", polarity: "bad" as const };

const DAYS: DaySeed[] = [
  {
    offset: 18,
    text: "Walked for thirty minutes before the light came up. Read a chapter in bed. No alcohol. Scrolled my phone until midnight.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...READ, sentence: 1 },
      { ...DRY, sentence: 2 },
      { ...SCROLL, sentence: 3 },
    ],
  },
  {
    offset: 16,
    text: "Took the long way home on foot. Two beers with Sam. Slept badly.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...LATE, sentence: 2 },
    ],
  },
  {
    offset: 15,
    text: "Read for twenty minutes on the sofa. Called my sister. In bed by eleven.",
    obs: [
      { ...READ, sentence: 0 },
      { ...CALL, sentence: 1 },
    ],
  },
  {
    offset: 13,
    text: "Walked in the rain for twenty-five minutes. No alcohol. Stayed up until one with the laptop.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...DRY, sentence: 1 },
      { ...LATE, sentence: 2 },
    ],
  },
  {
    offset: 12,
    text: "A long day. Walked for thirty-five minutes after work. Scrolled until two in the morning.",
    obs: [
      { ...WALK, sentence: 1 },
      { ...SCROLL, sentence: 2 },
    ],
  },
  {
    offset: 10,
    text: "Read for forty minutes. No alcohol. Called my mother.",
    obs: [
      { ...READ, sentence: 0 },
      { ...DRY, sentence: 1 },
      { ...CALL, sentence: 2 },
    ],
  },
  {
    offset: 9,
    text: "Walked to the market and back. Cooked dinner. Scrolled through the evening.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...SCROLL, sentence: 2 },
    ],
  },
  {
    offset: 7,
    text: "Walked for twenty minutes. Read a few pages. No alcohol. Asleep by ten.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...READ, sentence: 1 },
      { ...DRY, sentence: 2 },
    ],
  },
  {
    offset: 6,
    text: "Scrolled for an hour after lunch. Walked for forty minutes in the evening. No alcohol.",
    obs: [
      { ...SCROLL, sentence: 0 },
      { ...WALK, sentence: 1 },
      { ...DRY, sentence: 2 },
    ],
  },
  {
    offset: 4,
    text: "Read for thirty minutes. Called an old friend. Stayed up until one.",
    obs: [
      { ...READ, sentence: 0 },
      { ...CALL, sentence: 1 },
      { ...LATE, sentence: 2 },
    ],
  },
  {
    offset: 3,
    text: "Walked for thirty-five minutes. No alcohol. Slept badly.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...DRY, sentence: 1 },
      { ...LATE, sentence: 2 },
    ],
  },
  {
    offset: 2,
    text: "Scrolled until midnight. Walked for twenty-five minutes. Read for fifteen minutes.",
    obs: [
      { ...SCROLL, sentence: 0 },
      { ...WALK, sentence: 1 },
      { ...READ, sentence: 2 },
    ],
  },
  {
    offset: 1,
    text: "Walked for thirty minutes. Read for twenty minutes. No alcohol. Called my sister.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...READ, sentence: 1 },
      { ...DRY, sentence: 2 },
      { ...CALL, sentence: 3 },
    ],
  },
  {
    offset: 0,
    text: "Walked for thirty minutes before the light came up. Read for twenty minutes. No alcohol. Scrolled my phone until midnight.",
    obs: [
      { ...WALK, sentence: 0 },
      { ...READ, sentence: 1 },
      { ...DRY, sentence: 2 },
      { ...SCROLL, sentence: 3 },
    ],
  },
];

export function makeSampleData(today = todayKey()): AppData {
  const data = emptyAppData();
  data.profile = {
    ...data.profile,
    name: "Mara",
    birthYear: 1972,
    onboardingCompletedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
  };
  const entries: Entry[] = [];
  const observations: Observation[] = [];
  for (const day of DAYS) {
    const date = addDays(today, -day.offset);
    const isToday = day.offset === 0;
    const createdAt = new Date(`${date}T18:30:00`).toISOString();
    const closedAt = new Date(`${date}T22:40:00`).toISOString();
    // Today stays open in the sample so the loop can be seen end to end. The
    // save time is recent rather than a fixed evening hour that may not have
    // happened yet.
    const savedAt = isToday
      ? new Date(Math.max(new Date(`${date}T00:05:00`).getTime(), Date.now() - 45 * 60 * 1000)).toISOString()
      : closedAt;
    const entry: Entry = {
      id: date,
      date,
      text: day.text,
      createdAt,
      updatedAt: savedAt,
      revision: 1,
      safetyTier: "none",
      safetySaved: false,
      savedAt,
      sealedAt: isToday ? null : closedAt,
      sealedBy: isToday ? null : "you",
      sample: true,
    };
    entries.push(entry);
    const sentences = day.text.match(/[^.!?\n]+[.!?]*/g)?.map((s) => s.trim()) ?? [];
    for (const obs of day.obs) {
      observations.push({
        id: `sample-${date}-${obs.habit}`,
        entryId: entry.id,
        date,
        habit: obs.habit,
        label: obs.label,
        polarity: obs.polarity,
        quote: sentences[obs.sentence] ?? day.text,
        match: sentences[obs.sentence] ?? day.text,
        sentenceIndex: obs.sentence,
        entryRevision: 1,
        source: "ai",
        domains: domainsForHabit(obs.habit, obs.label),
        unit: unitForHabit(obs.habit, obs.label),
        replacement: "",
        createdAt: savedAt,
        sample: true,
      });
    }
  }
  data.entries = entries.sort((a, b) => (a.date < b.date ? 1 : -1));
  data.observations = observations;
  const focusStart = addDays(today, -8);
  data.focus = {
    habit: "scrolling",
    label: "Scrolling",
    replacement: "Put the phone aside and read a page of a book",
    startDate: focusStart,
    createdAt: new Date(`${focusStart}T19:00:00`).toISOString(),
    sample: true,
  };
  return data;
}
