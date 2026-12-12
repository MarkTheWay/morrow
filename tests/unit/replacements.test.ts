import { expect, it } from "vitest";
import { observation } from "../helpers";
import { replacements } from "../../src/lib/replacements";

const smoking = { habit: "smoking", label: "Smoking", quote: "I smoked.", match: "smoked" };

it("offers fruit, walking and music without a history", () => {
  expect(replacements(smoking, []).map(choice => choice.text)).toEqual([
    "Eat a piece of fruit", "Take a short walk", "Listen to a favorite song",
  ]);
});

it("ranks familiar alternatives by distinct Good days and avoids duplicates", () => {
  const options = replacements(smoking, [
    observation("2026-12-01", "drawing"), observation("2026-12-01", "drawing"),
    observation("2026-12-01", "reading"), observation("2026-12-02", "reading"),
    observation("2026-12-03", "music", "bad"),
  ]);
  expect(options.map(choice => choice.familiar)).toEqual([0, 2, 1]);
  expect(options[1].text).toMatch(/book/);
  expect(options[2].text).toMatch(/Sketch/);
});

it("keeps each moment separate even with a shared quote and strong reading history", () => {
  const quote = "I woke up and I start scrolling on my phone for like 30 minutes and I went to work, I did some gaming for 3 hours, watched a movie till midnight and after midnight I scroll till like 2 a.m. and then I slept.";
  const history = [observation("2026-12-01", "reading"), observation("2026-12-02", "reading")];
  const options = (habit: string, label: string, match: string) =>
    replacements({ habit, label, quote, match }, history).map(choice => choice.text);
  const morning = options("start_scrolling", "Start Scrolling", "I woke up and I start scrolling on my phone for like 30 minutes");
  const gaming = options("did_some_gaming", "Did Some Gaming", "I did some gaming for 3 hours");
  const night = options("scroll_till_2am", "Scroll Till Like 2 A.m.", "after midnight I scroll till like 2 a.m.");
  expect(morning[0]).toContain("curtains");
  expect(gaming[0]).toContain("round");
  expect(night[0]).toContain("book");
  expect(new Set([...morning, ...gaming, ...night]).size).toBe(9);
});

it("keeps medical labels out of the picker", () => {
  expect(replacements({ ...smoking, label: "Skipped medication" }, [])).toEqual([]);
});

it("uses the wake-up cue even when a later activity ends at midnight", () => {
  const context = {
    habit: "scrolling", label: "Scrolling", match: "started scrolling",
    quote: "I woke up and started scrolling, then watched a movie until midnight.",
  };
  expect(replacements(context, [])[0].text).toContain("curtains");
});

it("does not rank a favorite activity outside the relevant set", () => {
  const history = [observation("2026-12-01", "reading")];
  const context = { habit: "overspending", label: "Impulse shopping", match: "shopping", quote: "I went shopping." };
  const choices = replacements(context, history);
  expect(choices).toHaveLength(3);
  expect(choices.map(choice => choice.text).join(" ")).toMatch(/wish list.*own.*price/);
});
