import { describe, expect, it } from "vitest";
import { offerIdeas } from "../../src/lib/ideas";
import type { Proposal } from "../../src/lib/types";

function proposal(
  over: Partial<Proposal> & Pick<Proposal, "id" | "habit" | "label" | "polarity">,
): Proposal {
  return {
    quote: "A sentence from the page.",
    match: "A sentence",
    sentenceIndex: 0,
    note: "",
    source: "ai",
    domains: [],
    unit: "days",
    replacement: "",
    ...over,
  };
}

describe("offerIdeas", () => {
  it("gives late scrolling an idea for the same time", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "scroll",
        habit: "scrolling",
        label: "Scrolled on the phone for 2 hours",
        polarity: "bad",
        quote: "I scrolled on the phone until 2 in the morning.",
      }),
    ]);
    expect(bad.replacement).toBe("Choose a time to put the screen away");
  });

  it("gives daytime scrolling a different idea", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "scroll",
        habit: "scrolling",
        label: "Scrolled on the phone",
        polarity: "bad",
        quote: "I scrolled on the phone after lunch.",
      }),
    ]);
    expect(bad.replacement).toBe("Choose where to keep the phone during focus time");
  });

  it("gives late gaming an idea for the same time", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "game",
        habit: "gaming",
        label: "Gaming from 8pm to midnight",
        polarity: "bad",
        quote: "I was gaming from 8pm to midnight.",
      }),
    ]);
    expect(bad.replacement).toBe("Choose a time to stop gaming");
  });

  it("does not answer a late night with sleep at that same time", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "late",
        habit: "late_night",
        label: "Slept at 2 in the morning",
        polarity: "bad",
        quote: "I slept at 2 in the morning.",
      }),
    ]);
    expect(bad.replacement).toBe("Choose a time to wind down");
  });

  it("offers water for drinking and nothing for smoking", () => {
    const [drink, smoke] = offerIdeas([
      proposal({
        id: "drink",
        habit: "drinking",
        label: "Drank two beers",
        polarity: "bad",
        quote: "I drank two beers.",
      }),
      proposal({
        id: "smoke",
        habit: "smoking",
        label: "Smoked a cigarette",
        polarity: "bad",
        quote: "I smoked a cigarette.",
      }),
    ]);
    expect(drink.replacement).toBe("Pause and choose what you want to drink");
    expect(smoke.replacement).toBe("");
  });

  it("never forces an idea onto an unclear bad habit", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "argue",
        habit: "arguing",
        label: "Argued with my brother",
        polarity: "bad",
        quote: "I argued with my brother.",
      }),
    ]);
    expect(bad.replacement).toBe("");
  });

  it("leaves a good habit alone", () => {
    const [good] = offerIdeas([
      proposal({
        id: "walk",
        habit: "morning_walk",
        label: "Morning walk",
        polarity: "good",
        quote: "I walked before breakfast.",
      }),
    ]);
    expect(good.replacement).toBe("");
  });

  it("keeps an idea that a saved reading already carries", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "scroll",
        habit: "scrolling",
        label: "Scrolled on the phone",
        polarity: "bad",
        quote: "I scrolled until midnight.",
        replacement: "Choose a time to put the screen away",
      }),
    ]);
    expect(bad.replacement).toBe("Choose a time to put the screen away");
  });

  it("drops an idea when the habit itself is medical", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "med",
        habit: "skipped_medicine",
        label: "Skipped my medicine",
        polarity: "bad",
        quote: "I skipped my medicine.",
      }),
    ]);
    expect(bad.replacement).toBe("");
  });

  it("reads a clock time after midnight as late", () => {
    const [scroll] = offerIdeas([
      proposal({
        id: "scroll",
        habit: "scrolling",
        label: "Scrolled in bed",
        polarity: "bad",
        quote: "I scrolled in bed until 1:40 am.",
      }),
    ]);
    expect(scroll.replacement).toBe("Choose a time to put the screen away");
  });

  it("reads an eleven o'clock hour as late", () => {
    const [game] = offerIdeas([
      proposal({
        id: "game",
        habit: "gaming",
        label: "Gamed at night",
        polarity: "bad",
        quote: "I gamed until 11:30pm.",
      }),
    ]);
    expect(game.replacement).toBe("Choose a time to stop gaming");
  });

  it("does not call an afternoon hour late", () => {
    const [scroll] = offerIdeas([
      proposal({
        id: "scroll",
        habit: "scrolling",
        label: "Scrolled after lunch",
        polarity: "bad",
        quote: "I scrolled at 2 in the afternoon.",
      }),
    ]);
    expect(scroll.replacement).toBe("Choose where to keep the phone during focus time");
  });

  it("keeps the five-habit day free of one repeated idea", () => {
    const reading = [
      proposal({
        id: "wake",
        habit: "waking_early",
        label: "Woke up at 7am",
        polarity: "good",
        quote: "I woke up at 7am.",
      }),
      proposal({
        id: "study",
        habit: "studying",
        label: "Studied for 3 hours",
        polarity: "good",
        quote: "I studied for 3 hours.",
      }),
      proposal({
        id: "game",
        habit: "gaming",
        label: "Gaming from 8pm to midnight",
        polarity: "bad",
        quote: "I gamed from 8pm to midnight.",
      }),
      proposal({
        id: "scroll",
        habit: "scrolling",
        label: "Scrolled on the phone for 2 hours",
        polarity: "bad",
        quote: "I scrolled on the phone until 2 in the morning.",
      }),
      proposal({
        id: "sleep",
        habit: "late_night",
        label: "Slept at 2 in the morning",
        polarity: "bad",
        quote: "I slept at 2 in the morning.",
      }),
    ];
    const out = offerIdeas(reading);
    expect(out.map((item) => item.replacement)).toEqual([
      "",
      "",
      "Choose a time to stop gaming",
      "Choose a time to put the screen away",
      "Choose a time to wind down",
    ]);
  });
});
