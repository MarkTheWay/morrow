import { describe, expect, it } from "vitest";
import { addDays } from "../../src/lib/dates";
import { buildDomainViews, unitForHabit, unitForLabel } from "../../src/lib/domains";
import { getEvidence } from "../../src/lib/frequency";
import { appData, entry, observation } from "../helpers";

const TODAY = "2026-12-03";

describe("the counting unit", () => {
  it("uses a known habit's own unit", () => {
    expect(unitForHabit("morning_walk", "Morning walk")).toBe("morning walks");
    expect(unitForHabit("scrolling", "Scrolling")).toBe("scrolling evenings");
  });

  it("keeps an unknown label out of a made-up plural", () => {
    expect(unitForLabel("Walked after lunch")).toBe("days");
    expect(unitForLabel("Scrolled until midnight")).toBe("days");
    expect(unitForLabel("Journaling")).toBe("days");
  });

  it("does not turn a time of day into a unit", () => {
    expect(unitForLabel("Slept at 2 in the morning")).toBe("days");
    expect(unitForLabel("Slept in the morning")).toBe("days");
  });
});

function healthFor(data: ReturnType<typeof appData>) {
  return buildDomainViews(getEvidence(data, TODAY)).find((domain) => domain.id === "health")!;
}

function writtenDays(count: number) {
  return Array.from({ length: count }, (_, offset) => entry(addDays(TODAY, -offset), "A written day."));
}

describe("the domain radar", () => {
  it("draws the current and potential shape from good, bad and bad-only days", () => {
    const data = appData({
      entries: writtenDays(4),
      observations: [
        observation(TODAY, "morning_walk"),
        observation(addDays(TODAY, -1), "morning_walk"),
        observation(addDays(TODAY, -2), "late_night", "bad"),
        observation(addDays(TODAY, -3), "late_night", "bad"),
      ],
    });

    const health = healthFor(data);
    expect(health.goodDays).toBe(2);
    expect(health.badDays).toBe(2);
    expect(health.activeDays).toBe(4);
    expect(health.badOnlyDays).toBe(2);
    expect(health.currentShare).toBeCloseTo(0.5, 6);
    expect(health.potentialShare).toBeCloseTo(1, 6);
  });

  it("does not double-count a day that held both a good and a bad habit", () => {
    const data = appData({
      entries: writtenDays(4),
      observations: [
        observation(TODAY, "morning_walk"),
        observation(TODAY, "late_night", "bad"),
      ],
    });

    const health = healthFor(data);
    expect(health.activeDays).toBe(1);
    expect(health.badOnlyDays).toBe(0);
    expect(health.currentShare).toBeCloseTo(0.25, 6);
    expect(health.potentialShare).toBeCloseTo(0.25, 6);
  });

  it("waits for three reading days before drawing a shape", () => {
    const data = appData({
      entries: writtenDays(2),
      observations: [
        observation(TODAY, "morning_walk"),
        observation(addDays(TODAY, -1), "morning_walk"),
      ],
    });

    const health = healthFor(data);
    expect(health.currentShare).toBeNull();
    expect(health.potentialShare).toBeNull();
    expect(health.direction).toBe("quiet");
  });

  it("leaves a part of life quiet when no habit landed there", () => {
    const data = appData({ entries: writtenDays(3) });
    const views = buildDomainViews(getEvidence(data, TODAY));
    const home = views.find((domain) => domain.id === "home")!;

    expect(home.currentShare).toBeNull();
    expect(home.potentialShare).toBeNull();
    expect(home.habits).toEqual([]);
  });
});
