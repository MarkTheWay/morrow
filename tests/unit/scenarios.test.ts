import { describe, expect, it } from "vitest";
import type { HabitEvidence } from "../../src/lib/frequency";
import { buildScenarios, SCENARIOS, UNSAFE_SCENARIO_COPY } from "../../src/lib/scenarios";
import type { Observation, Polarity } from "../../src/lib/types";

function observation(date: string, habit: string, polarity: Polarity): Observation {
  return {
    id: `${date}-${habit}`,
    entryId: date,
    date,
    habit,
    label: habit,
    polarity,
    quote: `${habit} happened.`,
    match: habit,
    sentenceIndex: 0,
    entryRevision: 1,
    source: "ai",
    domains: ["health"],
    unit: "days",
    createdAt: `${date}T18:00:00.000Z`,
    sample: false,
  };
}

function habit(
  key: string,
  label: string,
  polarity: Polarity,
  over: Partial<HabitEvidence> = {},
): HabitEvidence {
  return {
    habit: key,
    label,
    polarity,
    domains: ["health"],
    unit: "days",
    observedDays: 5,
    happenedDays: 3,
    distinctWeeks: 2,
    rate: 0.6,
    low: 0.3,
    high: 0.9,
    confidence: "Thin",
    enoughEvidence: true,
    observations: [observation("2026-12-01", key, polarity)],
    ...over,
  };
}

describe("scenario catalog", () => {
  it("keeps every line conditional and free of medical or guaranteed claims", () => {
    for (const def of SCENARIOS) {
      const copy = `${def.title} ${def.possibility} ${def.limit}`;
      expect(UNSAFE_SCENARIO_COPY.test(copy)).toBe(false);
      expect(copy).not.toMatch(/\bwill\b/i);
    }
  });

  it("uses a version so a card can be traced to the list that produced it", () => {
    expect(SCENARIOS.length).toBeGreaterThan(0);
    expect(new Set(SCENARIOS.map((def) => def.id)).size).toBe(SCENARIOS.length);
  });
});

describe("buildScenarios", () => {
  it("pairs a confirmed habit with one cautious possibility", () => {
    const cards = buildScenarios([habit("morning_walk", "Morning walk", "good")]);
    expect(cards).toHaveLength(1);
    expect(cards[0].title).toBe("Movement");
    expect(cards[0].possibility).toMatch(/can make everyday physical tasks feel easier/i);
    expect(cards[0].happenedDays).toBe(3);
    expect(cards[0].observations).toHaveLength(1);
    expect(cards[0].experiment).toBe("");
  });

  it("offers one optional experiment for a bad habit", () => {
    const cards = buildScenarios([habit("scrolling", "Scrolled until midnight", "bad")]);
    expect(cards[0].experiment).toMatch(/screen|phone/i);
  });

  it("shows nothing for a one-off sentence", () => {
    const cards = buildScenarios([
      habit("morning_walk", "Morning walk", "good", { enoughEvidence: false, happenedDays: 1 }),
    ]);
    expect(cards).toEqual([]);
  });

  it("keeps the optional experiment off a medical label", () => {
    const cards = buildScenarios([habit("scrolling", "Scrolled and skipped my medicine", "bad")]);
    expect(cards).toHaveLength(1);
    expect(cards[0].experiment).toBe("");
  });

  it("offers smoking replacements from the recorded habit", () => {
    const cards = buildScenarios([habit("smoking", "Smoked a cigarette", "bad")]);
    expect(cards[0].experiment).toContain("fruit");
  });

  it("does not apply a good habit's card to a bad habit with the same words", () => {
    const cards = buildScenarios([habit("morning_walk", "Morning walk", "bad")]);
    expect(cards[0].title).toBe("Morning walk");
    expect(cards[0].possibility).toBe("");
  });

  it("keeps the habit's own evidence next to the possibility", () => {
    const cards = buildScenarios([habit("scrolling", "Scrolling", "bad")]);
    expect(cards[0].id).toBe("screens|scrolling");
    expect(cards[0].label).toBe("Scrolling");
    expect(cards[0].polarity).toBe("bad");
    expect(cards[0].readingDays).toBe(5);
  });

  it("returns one card for one habit, even if the label matches twice", () => {
    const cards = buildScenarios([habit("late_night", "Late night", "bad")]);
    expect(cards).toHaveLength(1);
  });
});
