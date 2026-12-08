import { beforeEach, describe, expect, it } from "vitest";
import { GUIDE_KEY, GUIDE_STEPS, hasSeenGuide, markGuideSeen } from "../../src/lib/guide";

describe("the walkthrough script", () => {
  it("has one clear job per step", () => {
    expect(GUIDE_STEPS.length).toBeGreaterThanOrEqual(7);
    expect(new Set(GUIDE_STEPS.map((step) => step.id)).size).toBe(GUIDE_STEPS.length);
    for (const step of GUIDE_STEPS) {
      expect(step.title.trim()).not.toBe("");
      expect(step.body.trim().length).toBeGreaterThan(30);
    }
  });

  it("does not promise an outcome or give medical advice", () => {
    const copy = GUIDE_STEPS.map((step) => `${step.title} ${step.body}`).join(" ");
    expect(copy).not.toMatch(/\b(?:diagnos\w*|disease\w*|calorie\w*|weight|diet\w*|medicine|medication|therapy|guarantee\w*)\b/i);
    expect(copy).not.toMatch(/\b(?:will|future|predict\w*|forecast\w*)\b/i);
  });

  it("starts at Today and points at real screens", () => {
    expect(GUIDE_STEPS[0].route).toBe("/today");
    const routes = GUIDE_STEPS.flatMap((step) => (step.route ? [step.route] : []));
    expect(routes).toContain("/patterns");
    for (const step of GUIDE_STEPS) {
      if (step.target) expect(step.target.startsWith(".")).toBe(true);
    }
  });
});

describe("the walkthrough flag", () => {
  beforeEach(() => localStorage.clear());

  it("starts unseen, then stays seen", () => {
    expect(hasSeenGuide()).toBe(false);
    markGuideSeen();
    expect(localStorage.getItem(GUIDE_KEY)).toBe("seen");
    expect(hasSeenGuide()).toBe(true);
  });

  it("treats an unreadable flag as seen so the tour never blocks a journal", () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error("blocked");
    };
    expect(hasSeenGuide()).toBe(true);
    Storage.prototype.getItem = original;
  });
});
