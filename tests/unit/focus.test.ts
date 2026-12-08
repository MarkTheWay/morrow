import { describe, expect, it } from "vitest";
import { getFocusEvidence } from "../../src/lib/focus";
import type { Focus } from "../../src/lib/types";
import { appData, entry, observation } from "../helpers";

const focus: Focus = {
  habit: "scrolling",
  label: "Scrolling",
  replacement: "A short walk after dinner",
  startDate: "2026-12-01",
  createdAt: "2026-12-01T19:00:00.000Z",
  sample: false,
};

describe("getFocusEvidence", () => {
  it("counts only saved readings from the start date through today", () => {
    const data = appData({
      entries: [
        entry("2026-11-30", "Before the target."),
        entry("2026-12-01", "I scrolled. I scrolled again."),
        entry("2026-12-02", "Saved without analysis.", { safetySaved: true }),
        entry("2026-12-03", "No reading yet.", { savedAt: null }),
        entry("2026-12-04", "I walked."),
        entry("2026-12-05", "After today.", { savedAt: "2026-12-05T18:00:00.000Z" }),
      ],
      observations: [
        observation("2026-11-30", "scrolling", "bad"),
        observation("2026-12-01", "scrolling", "bad"),
        observation("2026-12-01", "scrolling", "bad"),
        observation("2026-12-02", "scrolling", "bad"),
        observation("2026-12-03", "scrolling", "bad"),
        observation("2026-12-04", "walking", "good"),
        observation("2026-12-05", "scrolling", "bad"),
      ],
    });

    expect(getFocusEvidence(data, focus, "2026-12-04")).toEqual({
      readingDays: 2,
      oldHabitDays: 1,
      quietDays: 1,
    });
  });

  it("treats a day without a saved reading as silence, not a quiet day", () => {
    const data = appData({
      entries: [
        entry("2026-12-01", "No reading.", { savedAt: null }),
        entry("2026-12-02", "Saved without analysis.", { safetySaved: true }),
      ],
      observations: [observation("2026-12-01", "scrolling", "bad"), observation("2026-12-02", "scrolling", "bad")],
    });

    expect(getFocusEvidence(data, focus, "2026-12-02")).toEqual({
      readingDays: 0,
      oldHabitDays: 0,
      quietDays: 0,
    });
  });

  it("counts a different habit as a quiet reading day", () => {
    const data = appData({
      entries: [entry("2026-12-01", "I stayed up late.")],
      observations: [observation("2026-12-01", "late_night", "bad")],
    });

    expect(getFocusEvidence(data, focus, "2026-12-01")).toEqual({
      readingDays: 1,
      oldHabitDays: 0,
      quietDays: 1,
    });
  });
});
