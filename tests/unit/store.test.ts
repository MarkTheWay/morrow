import { describe, expect, it } from "vitest";
import { getSnapshot, initStore, releaseFocus, setFocus, textAtMidnight } from "../../src/state/store";
import { emptyAppData } from "../../src/lib/types";
import { entry } from "../helpers";

describe("textAtMidnight", () => {
  it("keeps the draft words when the page has no saved reading", () => {
    const open = entry("2026-12-03", "I walked.", { savedAt: null });
    expect(
      textAtMidnight(open, {
        date: "2026-12-03",
        text: "I walked. Then I read.",
        updatedAt: "2026-12-03T23:59:59.000Z",
      }),
    ).toBe("I walked. Then I read.");
  });

  it("keeps the saved reading's text, so its quote still points at real words", () => {
    const saved = entry("2026-12-03", "I walked.");
    expect(
      textAtMidnight(saved, {
        date: "2026-12-03",
        text: "I walked. Then I read.",
        updatedAt: "2026-12-03T23:59:59.000Z",
      }),
    ).toBe("I walked.");
  });

  it("ignores a draft from another day or an empty draft", () => {
    const open = entry("2026-12-03", "I walked.", { savedAt: null });
    expect(textAtMidnight(open, { date: "2026-12-02", text: "Old.", updatedAt: "x" })).toBe("I walked.");
    expect(textAtMidnight(open, { date: "2026-12-03", text: "   ", updatedAt: "x" })).toBe("I walked.");
    expect(textAtMidnight(open, null)).toBe("I walked.");
  });
});

describe("the chosen target", () => {
  it("stores one trimmed target and lets it go", () => {
    localStorage.setItem("morrow.v1", JSON.stringify(emptyAppData()));
    initStore();
    expect(getSnapshot().data.focus).toBeNull();

    setFocus({
      habit: "  scrolling  ",
      label: "  Scrolling  ",
      replacement: "  A short walk after dinner  ",
      startDate: "2026-12-07",
      createdAt: "2026-12-07T19:00:00.000Z",
      sample: false,
    });
    expect(getSnapshot().data.focus).toEqual({
      habit: "scrolling",
      label: "Scrolling",
      replacement: "A short walk after dinner",
      startDate: "2026-12-07",
      createdAt: "2026-12-07T19:00:00.000Z",
      sample: false,
    });
    const raw = JSON.parse(localStorage.getItem("morrow.v1")!) as { focus: { replacement: string } };
    expect(raw.focus.replacement).toBe("A short walk after dinner");

    releaseFocus();
    expect(getSnapshot().data.focus).toBeNull();
  });

  it("keeps the old target when a new one cannot be read", () => {
    setFocus({
      habit: "scrolling",
      label: "Scrolling",
      replacement: "A short walk after dinner",
      startDate: "2026-12-07",
      createdAt: "2026-12-07T19:00:00.000Z",
      sample: false,
    });
    setFocus({
      habit: "scrolling",
      label: "Scrolling",
      replacement: "   ",
      startDate: "2026-12-08",
      createdAt: "2026-12-08T19:00:00.000Z",
      sample: false,
    });
    expect(getSnapshot().data.focus?.replacement).toBe("A short walk after dinner");
    expect(getSnapshot().data.focus?.startDate).toBe("2026-12-07");
  });
});
