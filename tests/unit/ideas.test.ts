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
    expect(bad.replacement).toBe("Put the phone aside and read a page of a book");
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
    expect(bad.replacement).toBe("Put the phone down and take a short walk");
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
    expect(bad.replacement).toBe("Swap the last round for a quiet song before bed");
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
    expect(bad.replacement).toBe("Dim the lights and read a few pages before bed");
  });

  it("offers concrete alternatives for drinking and smoking", () => {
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
    expect(drink.replacement).toBe("Try sparkling water with lime");
    expect(smoke.replacement).toContain("fruit");
  });

  it("suggests a listening habit for arguments", () => {
    const [bad] = offerIdeas([
      proposal({
        id: "argue",
        habit: "arguing",
        label: "Argued with my brother",
        polarity: "bad",
        quote: "I argued with my brother.",
      }),
    ]);
    expect(bad.replacement).toContain("ask one question");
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
        replacement: "Put the phone aside and read a page of a book",
      }),
    ]);
    expect(bad.replacement).toBe("Put the phone aside and read a page of a book");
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
    expect(scroll.replacement).toBe("Put the phone aside and read a page of a book");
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
    expect(game.replacement).toBe("Swap the last round for a quiet song before bed");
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
    expect(scroll.replacement).toBe("Put the phone down and take a short walk");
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
      "Swap the last round for a quiet song before bed",
      "Put the phone aside and read a page of a book",
      "Dim the lights and read a few pages before bed",
    ]);
  });
});
