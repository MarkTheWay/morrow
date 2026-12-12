import { describe, expect, it } from "vitest";
import { buildJsonExport, buildMarkdownExport } from "../../src/lib/export";
import {
  KEYS,
  clearDraft,
  loadData,
  loadDraft,
  normalizeData,
  resetAll,
  saveData,
  saveDraft,
} from "../../src/lib/storage";
import { appData, entry, observation } from "../helpers";

describe("normalizeData", () => {
  it("keeps a midnight-locked draft separate from submitted readings on reload", () => {
    const draft = entry("2026-12-12", "A draft", { savedAt: null, sealedBy: "midnight" });
    const data = normalizeData({ schemaVersion: 1, entries: [draft] });
    expect(data?.entries[0].savedAt).toBeNull();
  });
  it("rejects a format it does not know", () => {
    expect(normalizeData({ schemaVersion: 2, entries: [] })).toBeNull();
    expect(normalizeData(null)).toBeNull();
  });

  it("fills missing sections with safe defaults", () => {
    const data = normalizeData({ schemaVersion: 1, entries: "not an array" })!;
    expect(data.entries).toEqual([]);
    expect("settings" in data).toBe(false);
    expect(data.safety.futurePaused).toBe(false);
    expect(data.profile.birthYear).toBeNull();
    expect(data.focus).toBeNull();
  });

  it("keeps valid stored sections", () => {
    const data = normalizeData({
      schemaVersion: 1,
      profile: { name: "Mara", birthYear: 1972 },
      entries: [entry("2026-12-03")],
    })!;
    expect(data.profile.name).toBe("Mara");
    expect(data.entries).toHaveLength(1);
  });

  it("rejects profile values that are not shaped like a profile", () => {
    const data = normalizeData({
      schemaVersion: 1,
      profile: {
        name: "Mara",
        birthYear: "1972",
        theme: "neon",
        onboardingCompletedAt: "not-a-date",
        firstFutureAt: "2026-12-01T09:00:00.000Z",
      },
    })!;
    expect(data.profile).toMatchObject({
      name: "Mara",
      birthYear: null,
      onboardingCompletedAt: null,
    });
    expect("theme" in data.profile).toBe(false);
    expect("firstFutureAt" in data.profile).toBe(false);
  });

  it("drops a subscription that cannot be read", () => {
    const data = normalizeData({
      schemaVersion: 1,
      subscription: { plan: "weekly", start: "not-a-date", end: null },
    })!;
    expect(data.subscription).toBeNull();
  });

  it("keeps a well-formed target and drops one that cannot be read", () => {
    const data = normalizeData({
      schemaVersion: 1,
      focus: {
        habit: "scrolling",
        label: "Scrolling",
        replacement: "A short walk after dinner",
        startDate: "2026-12-01",
        createdAt: "2026-12-01T19:00:00.000Z",
        sample: false,
      },
    })!;
    expect(data.focus).toEqual({
      habit: "scrolling",
      label: "Scrolling",
      replacement: "A short walk after dinner",
      startDate: "2026-12-01",
      createdAt: "2026-12-01T19:00:00.000Z",
      sample: false,
    });

    for (const broken of [
      { habit: "", replacement: "A short walk", startDate: "2026-12-01" },
      { habit: "scrolling", replacement: "", startDate: "2026-12-01" },
      { habit: "scrolling", replacement: "A short walk", startDate: "soon" },
      null,
      "not a target",
    ]) {
      expect(normalizeData({ schemaVersion: 1, focus: broken })!.focus).toBeNull();
    }
  });

  it("migrates an old confirmed day into a sealed day", () => {
    const data = normalizeData({
      schemaVersion: 1,
      entries: [{ date: "2026-12-03", text: "Old day.", confirmedAt: "2026-12-03T20:00:00.000Z" }],
    })!;
    expect(data.entries[0]).toMatchObject({
      sealedAt: "2026-12-03T20:00:00.000Z",
      sealedBy: "you",
      safetySaved: false,
    });
  });

  it("drops the old 'did not happen' rows instead of misreading them", () => {
    const data = normalizeData({
      schemaVersion: 1,
      entries: [],
      observations: [
        { date: "2026-12-03", habit: "alcohol", quote: "Two glasses.", happened: false },
        { date: "2026-12-03", habit: "walk", quote: "Walked.", happened: true },
      ],
    })!;
    expect(data.observations).toHaveLength(1);
    expect(data.observations[0]).toMatchObject({ habit: "walk", polarity: "good" });
  });

  it("drops an observation that has no sentence behind it", () => {
    const data = normalizeData({
      schemaVersion: 1,
      observations: [{ date: "2026-12-03", habit: "walk", quote: "" }],
    })!;
    expect(data.observations).toEqual([]);
  });

  it("ignores an old AI on/off setting instead of letting it turn the reader off", () => {
    const data = normalizeData({
      schemaVersion: 1,
      settings: { aiEnabled: false, aiBaseUrl: "https://old.example.com", aiModel: "old" },
    })!;
    expect("settings" in data).toBe(false);
  });
});

describe("loadData", () => {
  it("returns an empty journal when nothing is stored", () => {
    const loaded = loadData();
    expect(loaded.kind).toBe("empty");
    if (loaded.kind !== "unknown") expect(loaded.data.entries).toEqual([]);
  });

  it("keeps an unknown record instead of overwriting it", () => {
    localStorage.setItem(KEYS.data, JSON.stringify({ schemaVersion: 99, entries: [] }));
    const loaded = loadData();
    expect(loaded.kind).toBe("unknown");
    if (loaded.kind === "unknown") expect(loaded.raw).toContain("99");
  });

  it("reports malformed JSON as unknown", () => {
    localStorage.setItem(KEYS.data, "{not json");
    expect(loadData().kind).toBe("unknown");
  });

  it("round-trips a saved journal", () => {
    const data = appData({ entries: [entry("2026-12-03", "I walked.")] });
    expect(saveData(data).ok).toBe(true);
    const loaded = loadData();
    expect(loaded.kind).toBe("ok");
    if (loaded.kind === "ok") expect(loaded.data.entries[0].text).toBe("I walked.");
  });
});

describe("draft", () => {
  it("saves the page in progress and clears it when the day closes", () => {
    saveDraft({ date: "2026-12-03", text: "Half a page.", updatedAt: "2026-12-03T19:00:00.000Z" });
    expect(loadDraft()).toMatchObject({ date: "2026-12-03", text: "Half a page." });
    clearDraft();
    expect(loadDraft()).toBeNull();
  });

  it("ignores a draft that is not shaped like one", () => {
    localStorage.setItem(KEYS.draft, JSON.stringify({ date: 3, text: null }));
    expect(loadDraft()).toBeNull();
  });
});

describe("resetAll", () => {
  it("removes every Morrow key but leaves other browser storage alone", () => {
    localStorage.setItem(KEYS.data, "x");
    localStorage.setItem(KEYS.sample, "y");
    localStorage.setItem(KEYS.draft, "z");
    localStorage.setItem("someone-else", "keep");
    resetAll();
    expect(localStorage.getItem(KEYS.data)).toBeNull();
    expect(localStorage.getItem(KEYS.sample)).toBeNull();
    expect(localStorage.getItem(KEYS.draft)).toBeNull();
    expect(localStorage.getItem("someone-else")).toBe("keep");
  });
});

describe("exports", () => {
  const data = appData({
    entries: [
      entry("2026-12-03", "I walked for thirty minutes.", { safetySaved: true }),
      entry("2026-12-02", "A sample day.", { sample: true }),
    ],
    observations: [
      observation("2026-12-03", "morning_walk", "good", {
        quote: "I walked for thirty minutes.",
        label: "Morning walk",
      }),
    ],
    focus: {
      habit: "scrolling",
      label: "Scrolling",
      replacement: "A short walk after dinner",
      startDate: "2026-12-01",
      createdAt: "2026-12-01T19:00:00.000Z",
      sample: false,
    },
  });

  it("exports the journal without any provider detail", () => {
    const json = buildJsonExport(data);
    expect(json).toContain("I walked for thirty minutes.");
    expect(json).toContain("Morning walk");
    expect(json).toContain("A short walk after dinner");
    expect(json).not.toContain("A sample day.");
    expect(JSON.parse(json).note).toMatch(/never includes/i);
    expect(json).not.toMatch(/api[_-]?key/i);
  });

  it("writes a readable diary with exact quotes and a plain boundary", () => {
    const markdown = buildMarkdownExport(data);
    expect(markdown).toContain("# Morrow");
    expect(markdown).toContain("I walked for thirty minutes.");
    expect(markdown).toContain("> I walked for thirty minutes.");
    expect(markdown).toContain("Saved without analysis.");
    expect(markdown).toContain("Sealed by you.");
    expect(markdown).toContain("## Your experiment");
    expect(markdown).toContain("Instead of Scrolling: A short walk after dinner.");
    expect(markdown).not.toContain("A sample day.");
    expect(markdown).toMatch(/not medical care/i);
  });

  it("never exports a sample target", () => {
    const sampleTarget = appData({
      focus: { ...data.focus!, sample: true },
    });
    expect(buildJsonExport(sampleTarget)).not.toContain("A short walk after dinner");
    expect(buildMarkdownExport(sampleTarget)).not.toContain("Your experiment");
  });
});
