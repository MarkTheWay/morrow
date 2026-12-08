import { describe, expect, it } from "vitest";
import { addDays } from "../../src/lib/dates";
import { getEvidence, readingDates, wilson } from "../../src/lib/frequency";
import { appData, entry, observation } from "../helpers";

const TODAY = "2026-12-03";

describe("wilson", () => {
  it("brackets the observed rate without leaving zero to one", () => {
    const { low, high } = wilson(0.5, 10);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThan(0.5);
    expect(high).toBeGreaterThan(0.5);
    expect(high).toBeLessThan(1);
  });

  it("returns zero width when there are no reading days", () => {
    expect(wilson(0.5, 0)).toEqual({ low: 0, high: 0 });
  });
});

describe("readingDates", () => {
  it("counts written days with a reading that did not stop at safety", () => {
    const data = appData({
      entries: [
        entry(TODAY, "Walked."),
        entry(addDays(TODAY, -1), "Walked.", { savedAt: null, sealedAt: null, sealedBy: null }),
        entry(addDays(TODAY, -2), "Walked.", { safetySaved: true }),
        entry(addDays(TODAY, -3), "   "),
        entry(addDays(TODAY, -4), "Walked.", {
          savedAt: null,
          sealedAt: `${addDays(TODAY, -4)}T23:59:59.000Z`,
          sealedBy: "midnight",
        }),
      ],
    });
    expect([...readingDates(data)]).toEqual([TODAY]);
  });
});

describe("getEvidence", () => {
  it("divides by reading days, not by mentions or calendar days", () => {
    const data = appData({
      entries: [
        entry(TODAY, "Walked before work."),
        entry(addDays(TODAY, -1), "Rained all day."),
        entry(addDays(TODAY, -2), "Walked at dusk."),
        entry(addDays(TODAY, -3), "Walked.", { savedAt: null, sealedAt: null, sealedBy: null }),
        entry(addDays(TODAY, -4), "Walked.", { safetySaved: true }),
        entry(addDays(TODAY, -5), "Walked.", {
          savedAt: null,
          sealedAt: `${addDays(TODAY, -5)}T23:59:59.000Z`,
          sealedBy: "midnight",
        }),
      ],
      observations: [
        observation(TODAY, "morning_walk"),
        observation(addDays(TODAY, -2), "morning_walk"),
      ],
    });
    const evidence = getEvidence(data, TODAY);
    expect(evidence.window).toHaveLength(21);
    expect(evidence.readingDays).toBe(3);
    expect(evidence.writtenDays).toBe(6);
    const walk = evidence.habits[0];
    expect(walk.observedDays).toBe(3);
    expect(walk.happenedDays).toBe(2);
    expect(walk.rate).toBeCloseTo(2 / 3, 6);
  });

  it("treats a day without a mention as silence in the denominator only", () => {
    const entries = [0, 1, 2, 3, 4, 5, 6, 7].map((offset) => entry(addDays(TODAY, -offset), "A written day."));
    const data = appData({
      entries,
      observations: [0, 2, 4, 7].map((offset) => observation(addDays(TODAY, -offset), "morning_walk")),
    });
    const habit = getEvidence(data, TODAY).habits[0];
    expect(habit.observedDays).toBe(8);
    expect(habit.happenedDays).toBe(4);
    expect(habit.rate).toBeCloseTo(0.5, 6);
    expect(habit.distinctWeeks).toBe(2);
    expect(habit.confidence).toBe("Steady");
    expect(habit.enoughEvidence).toBe(true);
  });

  it("reaches Strong only with three weeks of evidence", () => {
    const entries = Array.from({ length: 16 }, (_, offset) => entry(addDays(TODAY, -offset), "A written day."));
    const data = appData({
      entries,
      observations: [0, 1, 7, 8, 14, 15].map((offset) => observation(addDays(TODAY, -offset), "morning_walk")),
    });
    const habit = getEvidence(data, TODAY).habits[0];
    expect(habit.happenedDays).toBe(6);
    expect(habit.distinctWeeks).toBe(3);
    expect(habit.confidence).toBe("Strong");
  });

  it("counts a habit-day once when two readers found the same thing", () => {
    const data = appData({
      entries: [entry(TODAY, "Walked twice.")],
      observations: [
        observation(TODAY, "morning_walk"),
        observation(TODAY, "morning_walk", "good", { id: "second" }),
      ],
    });
    expect(getEvidence(data, TODAY).habits[0].happenedDays).toBe(1);
  });

  it("leaves observations outside the three weeks out of the ledger", () => {
    const data = appData({
      entries: [entry(addDays(TODAY, -25), "Walked.")],
      observations: [observation(addDays(TODAY, -25), "morning_walk")],
    });
    expect(getEvidence(data, TODAY).habits).toEqual([]);
  });

  it("puts Good before Bad, then the most frequent line", () => {
    const data = appData({
      entries: [entry(TODAY, "A day."), entry(addDays(TODAY, -1), "Another.")],
      observations: [
        observation(TODAY, "scrolling", "bad"),
        observation(addDays(TODAY, -1), "scrolling", "bad"),
        observation(TODAY, "reading", "good"),
      ],
    });
    expect(getEvidence(data, TODAY).habits.map((h) => h.habit)).toEqual(["reading", "scrolling"]);
    expect(getEvidence(data, TODAY).habits[0].polarity).toBe("good");
  });

  it("marks reading, written and safety ticks honestly", () => {
    const data = appData({
      entries: [
        entry(TODAY, "Walked."),
        entry(addDays(TODAY, -1), "Sat still.", { savedAt: null, sealedAt: null, sealedBy: null }),
        entry(addDays(TODAY, -2), "Hard day.", { safetySaved: true }),
      ],
    });
    const ticks = getEvidence(data, TODAY).ticks;
    expect(ticks).toHaveLength(21);
    expect(ticks[20]).toMatchObject({ reading: true, written: true, today: true });
    expect(ticks[19]).toMatchObject({ reading: false, written: true });
    expect(ticks[18]).toMatchObject({ reading: false, written: true, safety: true });
  });
});
