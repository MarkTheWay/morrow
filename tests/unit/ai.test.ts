import { describe, expect, it, vi } from "vitest";
import { AI_CHAR_CAP, AiError, aiFailureMessage, parseHabits, readWithAi, testConnection } from "../../src/lib/ai";

function responseWith(content: string): Response {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content } }] }),
    text: async () => content,
  } as Response;
}

function errorResponse(status: number, body = ""): Response {
  return {
    ok: false,
    status,
    json: async () => ({}),
    text: async () => body,
  } as Response;
}

const ENTRY = "I walked for thirty minutes. I did not read. Two glasses of wine.";

describe("parseHabits", () => {
  it("keeps a habit only when its quote is in today's entry", () => {
    const content = JSON.stringify({
      habits: [
        { key: "morning_walk", label: "Morning walk", polarity: "good", quote: "I walked for thirty minutes.", note: "Before work." },
        { key: "reading", label: "Reading", polarity: "good", quote: "I read a chapter.", note: "Invented." },
      ],
    });
    const parsed = parseHabits(content, ENTRY);
    expect(parsed.ok).toBe(true);
    expect(parsed.proposals).toHaveLength(1);
    expect(parsed.proposals[0]).toMatchObject({ habit: "morning_walk", label: "Morning walk", polarity: "good" });
    expect(parsed.rejected).toBe(1);
  });

  it("accepts a phrase inside a sentence and marks the exact phrase", () => {
    const content = JSON.stringify({
      habits: [{ key: "morning_walk", label: "Morning walk", polarity: "good", quote: "walked for thirty minutes" }],
    });
    const [proposal] = parseHabits(content, ENTRY).proposals;
    expect(proposal.quote).toBe("I walked for thirty minutes.");
    expect(proposal.match).toBe("walked for thirty minutes");
  });

  it("keeps a short but exact phrase such as a distance", () => {
    const entry = "I read 3 books, run 5km, slept 8 hours, and smoked 20 cigarettes.";
    const content = JSON.stringify({
      habits: [{ key: "running", label: "Running", polarity: "good", quote: "run 5km" }],
    });
    const [proposal] = parseHabits(content, entry).proposals;
    expect(proposal).toMatchObject({ habit: "running", label: "Running", match: "run 5km" });
    expect(proposal.quote).toBe(entry);
  });

  it("ignores a better habit the model invents", () => {
    const entry = "I scrolled until midnight. I walked at lunch.";
    const content = JSON.stringify({
      habits: [
        {
          key: "scrolling",
          label: "Scrolling",
          polarity: "bad",
          quote: "I scrolled until midnight.",
          replacement: "A short walk after dinner",
        },
        {
          key: "walking",
          label: "Walking",
          polarity: "good",
          quote: "I walked at lunch.",
          replacement: "Walk more",
        },
      ],
    });
    const parsed = parseHabits(content, entry);
    expect(parsed.proposals[0].replacement).toBe("");
    expect(parsed.proposals[1].replacement).toBe("");
  });

  it("builds the unit from the label instead of the model", () => {
    const entry = "I scrolled until midnight.";
    const content = JSON.stringify({
      habits: [
        {
          key: "scrolling",
          label: "Scrolling",
          polarity: "bad",
          quote: "I scrolled until midnight.",
          unit: "invented evening units",
        },
      ],
    });
    expect(parseHabits(content, entry).proposals[0].unit).toBe("scrolling evenings");
  });

  it("lifts the first letter of a lower-case label without changing a word", () => {
    const entry = "I walked for thirty minutes.";
    const content = JSON.stringify({
      habits: [
        {
          key: "morning_walk",
          label: "walked for thirty minutes",
          polarity: "good",
          quote: "I walked for thirty minutes.",
        },
      ],
    });
    expect(parseHabits(content, entry).proposals[0].label).toBe("Walked for thirty minutes");
  });

  it("still rejects a quote too short to be a phrase", () => {
    const content = JSON.stringify({
      habits: [{ key: "reading", label: "Reading", polarity: "good", quote: "I" }],
    });
    expect(parseHabits(content, ENTRY).proposals).toHaveLength(0);
  });

  it("accepts a time when the model spaces the dots differently", () => {
    const entry = "I was gaming from 8p.m to 2 a.m. Then I slept.";
    const content = JSON.stringify({
      habits: [
        {
          key: "late_gaming",
          label: "Late Gaming",
          polarity: "bad",
          quote: "gaming from 8 p.m. to 2 a.m.",
        },
      ],
    });
    const [proposal] = parseHabits(content, entry).proposals;
    expect(proposal.match).toBe("gaming from 8p.m to 2 a.m");
  });

  it("still rejects a changed word or time", () => {
    const entry = "I was gaming from 8p.m to 2 a.m. Then I slept.";
    const content = JSON.stringify({
      habits: [
        {
          key: "late_gaming",
          label: "Late Gaming",
          polarity: "bad",
          quote: "gaming from 8 p.m. to 3 a.m.",
        },
      ],
    });
    expect(parseHabits(content, entry).proposals).toHaveLength(0);
  });

  it("matches a quote that carries a time written with dots", () => {
    const entry = "I was gaming from 8p.m to 2 a.m. Then I slept.";
    const content = JSON.stringify({
      habits: [
        {
          key: "late_gaming",
          label: "Late Gaming",
          polarity: "bad",
          quote: "gaming from 8p.m to 2 a.m",
          domains: ["health", "mind"],
          unit: "late gaming nights",
        },
      ],
    });
    const [proposal] = parseHabits(content, entry).proposals;
    expect(proposal).toMatchObject({
      habit: "late_gaming",
      label: "Late Gaming",
      polarity: "bad",
      match: "gaming from 8p.m to 2 a.m",
    });
    expect(proposal.quote).toBe("I was gaming from 8p.m to 2 a.m.");
  });

  it("keeps up to twenty habits from a detailed day", () => {
    const sentences = Array.from({ length: 24 }, (_, i) => `I did habit number ${i + 1} today.`);
    const entry = sentences.join(" ");
    const content = JSON.stringify({
      habits: sentences.map((quote, i) => ({
        key: `habit_${i}`,
        label: `Habit ${i}`,
        polarity: "good",
        quote,
      })),
    });
    expect(parseHabits(content, entry).proposals).toHaveLength(20);
  });

  it("keeps every habit when one sentence lists them", () => {
    const entry = "I read 3 books, run 5km, slept 8 hours, and smoked 20 cigarettes, and played 5 hours video games";
    const content = JSON.stringify({
      habits: [
        { key: "reading_books", label: "Reading Books", polarity: "good", quote: "I read 3 books" },
        { key: "running", label: "Running", polarity: "good", quote: "run 5km" },
        { key: "sleeping", label: "Sleeping", polarity: "good", quote: "slept 8 hours" },
        { key: "smoking", label: "Smoking Cigarettes", polarity: "bad", quote: "smoked 20 cigarettes" },
        { key: "video_games", label: "Playing Video Games", polarity: "bad", quote: "played 5 hours video games" },
      ],
    });
    const parsed = parseHabits(content, entry);
    expect(parsed.ok).toBe(true);
    expect(parsed.rejected).toBe(0);
    expect(parsed.proposals.map((proposal) => proposal.habit)).toEqual([
      "reading_books",
      "running",
      "sleeping",
      "smoking",
      "video_games",
    ]);
    expect(parsed.proposals.find((proposal) => proposal.habit === "running")?.match).toBe("run 5km");
  });

  it("reuses the known key, label and polarity for a returning habit", () => {
    const content = JSON.stringify({
      habits: [{ key: "Morning_Walk", label: "A walk", polarity: "bad", quote: "I walked for thirty minutes." }],
    });
    const [proposal] = parseHabits(content, ENTRY, [
      { key: "morning_walk", label: "Morning walk", polarity: "good" },
    ]).proposals;
    expect(proposal).toMatchObject({ habit: "morning_walk", label: "Morning walk", polarity: "good" });
  });

  it("counts the same habit once even when the model repeats it", () => {
    const content = JSON.stringify({
      habits: [
        { key: "morning_walk", label: "Morning walk", polarity: "good", quote: "I walked for thirty minutes." },
        { key: "morning_walk", label: "Morning walk", polarity: "good", quote: "I walked for thirty minutes." },
      ],
    });
    expect(parseHabits(content, ENTRY).proposals).toHaveLength(1);
  });

  it("refuses a payload without a habits list", () => {
    expect(parseHabits(JSON.stringify({ habits: "nope" }), ENTRY).ok).toBe(false);
    expect(parseHabits("nothing here", ENTRY).ok).toBe(false);
    expect(parseHabits("```json\n{\"habits\":[]}\n```", ENTRY).ok).toBe(true);
  });

  it("never carries a reasoning field into a proposal", () => {
    const content = JSON.stringify({
      reasoning: "private chain of thought",
      habits: [{ key: "morning_walk", label: "Morning walk", polarity: "good", quote: "I walked for thirty minutes.", reasoning: "why" }],
    });
    const [proposal] = parseHabits(content, ENTRY).proposals;
    expect(proposal).not.toHaveProperty("reasoning");
    expect(JSON.stringify(proposal)).not.toContain("private chain of thought");
  });
});

describe("readWithAi", () => {
  it("accepts a page with no described habits without retrying", async () => {
    const fetchImpl = vi.fn(async () => responseWith(JSON.stringify({ habits: [] })));
    const proposals = await readWithAi({
      date: "2026-12-03",
      text: "The sky was grey today.",
      flagged: false,
      fetchImpl,
    });
    expect(proposals).toEqual([]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("never sends an entry that stopped at the safety page", async () => {
    const fetchImpl = vi.fn();
    await expect(
      readWithAi({ date: "2026-12-03", text: ENTRY, flagged: true, fetchImpl }),
    ).rejects.toMatchObject({ code: "flagged" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses text over the character cap", async () => {
    const fetchImpl = vi.fn();
    await expect(
      readWithAi({
        date: "2026-12-03",
        text: "a".repeat(AI_CHAR_CAP + 1),
        
        flagged: false,
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "too-long" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses an empty page", async () => {
    const fetchImpl = vi.fn();
    await expect(
      readWithAi({ date: "2026-12-03", text: "   ", flagged: false, fetchImpl }),
    ).rejects.toMatchObject({ code: "empty" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends today's page, the known habits and the recent context", async () => {
    const fetchImpl = vi.fn(async () =>
      responseWith(
        JSON.stringify({
          habits: [{ key: "morning_walk", label: "Morning walk", polarity: "good", quote: "I walked for thirty minutes." }],
        }),
      ),
    );
    const proposals = await readWithAi({
      date: "2026-12-03",
      text: ENTRY,
      
      flagged: false,
      known: [{ key: "morning_walk", label: "Morning walk", polarity: "good" }],
      recent: [{ date: "2026-12-02", text: "A quiet day." }],
      fetchImpl,
    });
    expect(proposals).toHaveLength(1);
    const body = String((fetchImpl.mock.calls[0] as unknown[])[1] && ((fetchImpl.mock.calls[0] as unknown[])[1] as RequestInit).body);
    expect(body).toContain("I walked for thirty minutes.");
    expect(body).toContain("morning_walk");
    expect(body).toContain("A quiet day.");
    expect(body).toContain("<entry date=");
    const sent = JSON.parse(body) as Record<string, unknown>;
    expect(sent.model).toBe("deepseek/deepseek-v4.1-flash:free");
    expect(sent.reasoning).toEqual({ effort: "none" });
  });

  it("keeps only the habits that match a sentence and drops the invented ones", async () => {
    const fetchImpl = vi.fn(async () =>
      responseWith(
        JSON.stringify({
          habits: [
            { key: "morning_walk", label: "Morning walk", polarity: "good", quote: "I walked for thirty minutes." },
            { key: "reading", label: "Reading", polarity: "good", quote: "I finished a novel." },
          ],
        }),
      ),
    );
    const proposals = await readWithAi({ date: "2026-12-03", text: ENTRY, flagged: false, fetchImpl });
    expect(proposals.map((p) => p.habit)).toEqual(["morning_walk"]);
    expect(proposals[0].source).toBe("ai");
  });

  it("throws invalid when nothing the model said can be matched", async () => {
    const fetchImpl = vi.fn(async () =>
      responseWith(JSON.stringify({ habits: [{ key: "reading", label: "Reading", polarity: "good", quote: "I finished a novel." }] })),
    );
    await expect(
      readWithAi({ date: "2026-12-03", text: ENTRY, flagged: false, fetchImpl }),
    ).rejects.toMatchObject({ code: "invalid" });
  });

  it("maps an unreachable route to a quiet network failure", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down");
    });
    await expect(
      readWithAi({ date: "2026-12-03", text: ENTRY, flagged: false, fetchImpl }),
    ).rejects.toMatchObject({ code: "network" });
  });

  it("maps an aborted request to a timeout", async () => {
    const fetchImpl = vi.fn(async () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      throw error;
    });
    await expect(
      readWithAi({ date: "2026-12-03", text: ENTRY, flagged: false, fetchImpl, timeoutMs: 10 }),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("explains a missing server route without leaking a key", async () => {
    const fetchImpl = vi.fn(async () => errorResponse(503, "no key"));
    await expect(
      readWithAi({ date: "2026-12-03", text: ENTRY, flagged: false, fetchImpl }),
    ).rejects.toMatchObject({ code: "disabled" });
  });

  it("sends no journal text in a connection test", async () => {
    const fetchImpl = vi.fn(async () => responseWith("ok"));
    await testConnection(fetchImpl);
    const body = String((fetchImpl.mock.calls[0] as unknown[])[1] && ((fetchImpl.mock.calls[0] as unknown[])[1] as RequestInit).body);
    expect(body).toContain("ok?");
    expect(body.toLowerCase()).not.toContain("journal");
    expect(body).not.toContain("walked");
  });
});

describe("aiFailureMessage", () => {
  it("never returns a raw provider body or key", () => {
    const message = aiFailureMessage(new AiError("auth", "bad key sk-secret"));
    expect(message).toMatch(/could not sign in/i);
    expect(message).not.toContain("sk-secret");
  });

  it("always leaves the on-device reader in the sentence", () => {
    expect(aiFailureMessage(new AiError("timeout", "slow"))).toMatch(/on-device/i);
    expect(aiFailureMessage(new Error("boom"))).toMatch(/on-device/i);
  });
});
