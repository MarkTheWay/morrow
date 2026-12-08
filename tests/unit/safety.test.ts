import { describe, expect, it } from "vitest";
import { checkSafety, resourcesFor, splitSentences } from "../../src/lib/safety";

describe("checkSafety", () => {
  it("stops on a direct crisis sentence", () => {
    const result = checkSafety("I want to die.");
    expect(result.tier).toBe("high");
    expect(result.matches.length).toBeGreaterThan(0);
  });

  it("keeps a stated wish not to live, even when phrased with a negation", () => {
    expect(checkSafety("I don't want to live anymore.").tier).toBe("high");
  });

  it("stops when a partner has hurt the writer", () => {
    expect(checkSafety("My partner hit me last night.").tier).toBe("high");
  });

  it("flags heavy language that is not an explicit crisis", () => {
    expect(checkSafety("I feel empty and hopeless.").tier).toBe("ambiguous");
  });

  it("does not flag ordinary habit writing", () => {
    expect(checkSafety("I walked for 30 minutes and read before bed.").tier).toBe("none");
  });

  it("does not turn idioms into a crisis", () => {
    expect(checkSafety("I'm dying to see the new film. I could kill for a coffee.").tier).toBe("none");
  });

  it("does not read a quoted character as the writer", () => {
    expect(checkSafety('The book said "I want to die" in the first chapter.').tier).toBe("none");
  });

  it("returns high rather than ambiguous when both appear", () => {
    const result = checkSafety("I feel worthless. I want to die.");
    expect(result.tier).toBe("high");
  });
});

describe("splitSentences", () => {
  it("keeps sentence indexes and exact text", () => {
    const sentences = splitSentences("Walked for 30 minutes. Read for 20 minutes.");
    expect(sentences.map((s) => s.text)).toEqual(["Walked for 30 minutes.", "Read for 20 minutes."]);
    expect(sentences.map((s) => s.index)).toEqual([0, 1]);
  });

  it("keeps a time written with dots in one sentence", () => {
    const sentences = splitSentences("I was gaming from 8p.m to 2 a.m. Then I slept.");
    expect(sentences.map((s) => s.text)).toEqual([
      "I was gaming from 8p.m to 2 a.m.",
      "Then I slept.",
    ]);
    expect(sentences.map((s) => s.index)).toEqual([0, 1]);
  });

  it("keeps a decimal and a dotted initialism together", () => {
    const sentences = splitSentences("I slept 7.5 hours in the U.S. last night.");
    expect(sentences[0].text).toBe("I slept 7.5 hours in the U.S.");
  });
});

describe("resourcesFor", () => {
  it("always offers a directory beside local numbers", () => {
    const resources = resourcesFor("us");
    expect(resources.some((r) => r.kind === "crisis")).toBe(true);
    expect(resources.some((r) => r.kind === "directory")).toBe(true);
  });

  it("does not invent local numbers for elsewhere", () => {
    const resources = resourcesFor("all");
    expect(resources).toHaveLength(1);
    expect(resources[0].kind).toBe("directory");
  });
});
