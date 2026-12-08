import { describe, expect, it } from "vitest";
import { readLocally } from "../../src/lib/reader";

describe("readLocally", () => {
  it("reads four habits from one ordinary entry", () => {
    const text =
      "Walked for thirty minutes before the light. Read for twenty minutes in bed. Didn't drink. Two glasses of wine with dinner.";
    const result = readLocally(text);
    expect(result.reader).toBe("pattern");
    expect(result.proposals.map((p) => p.habit)).toEqual([
      "morning_walk",
      "reading",
      "no_alcohol",
      "drinking",
    ]);
    expect(result.proposals.map((p) => p.polarity)).toEqual(["good", "good", "good", "bad"]);
  });

  it("ties every proposal to an exact sentence in the entry", () => {
    const text = "I read for twenty-five minutes. I did not walk. Two glasses of wine with dinner.";
    for (const proposal of readLocally(text).proposals) {
      expect(text).toContain(proposal.quote);
      expect(proposal.quote).toContain(proposal.match);
    }
  });

  it("reads a negation as the good version, not the bad one", () => {
    const result = readLocally("I didn't drink last night.");
    expect(result.proposals).toHaveLength(1);
    expect(result.proposals[0]).toMatchObject({ habit: "no_alcohol", polarity: "good" });
    expect(result.proposals.some((p) => p.habit === "drinking")).toBe(false);
  });

  it("marks a skipped walk as a bad habit, not a good one", () => {
    const result = readLocally("I didn't walk today.");
    expect(result.proposals).toEqual([
      expect.objectContaining({ habit: "skipped_movement", polarity: "bad" }),
    ]);
  });

  it("never invents a habit from a plain sentence", () => {
    expect(readLocally("The sky was grey and the bus was late.").proposals).toEqual([]);
  });

  it("keeps at most four lines so the reading stays readable", () => {
    const text = "I walked. I read. I went to the gym. I cooked dinner. I meditated. I called my mother.";
    expect(readLocally(text).proposals).toHaveLength(4);
  });

  it("uses each sentence at most once", () => {
    const result = readLocally("I walked to the shop and read the sign.");
    expect(new Set(result.proposals.map((p) => p.sentenceIndex)).size).toBe(result.proposals.length);
  });
});
