import { expect, it } from "vitest";
import { observation } from "../helpers";
import { replacements } from "../../src/lib/replacements";

it("offers fruit, walking and music without a history", () => {
  expect(replacements("Eat a piece of fruit", []).map(choice => choice.text)).toEqual([
    "Eat a piece of fruit", "Take a short walk", "Listen to a favorite song",
  ]);
});

it("ranks familiar alternatives by distinct Good days and avoids duplicates", () => {
  const options = replacements("Eat a piece of fruit", [
    observation("2026-12-01", "drawing"), observation("2026-12-01", "drawing"),
    observation("2026-12-01", "reading"), observation("2026-12-02", "reading"),
    observation("2026-12-03", "music", "bad"),
  ]);
  expect(options.map(choice => choice.familiar)).toEqual([0, 2, 1]);
  expect(options[1].text).toMatch(/book/);
  expect(options[2].text).toMatch(/Sketch/);
});
