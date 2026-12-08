import { describe, expect, it, vi } from "vitest";
import {
  MAX_AUDIO_BYTES,
  MAX_TRANSCRIPT_CHARS,
  chooseAudioMimeType,
  formatRecordingTime,
  joinTranscript,
  microphoneErrorMessage,
  normalizeTranscript,
  transcribeAudio,
} from "../../src/lib/transcribe";

function audioBlob(type = "audio/webm"): Blob {
  return new Blob(["not really audio"], { type });
}

describe("recording helpers", () => {
  it("chooses the first container the browser supports", () => {
    expect(chooseAudioMimeType((type) => type === "audio/mp4")).toBe("audio/mp4");
    expect(chooseAudioMimeType((type) => type.startsWith("audio/webm"))).toBe("audio/webm;codecs=opus");
    expect(chooseAudioMimeType(() => false)).toBe("");
  });

  it("formats a timer without a leading zero on minutes", () => {
    expect(formatRecordingTime(0)).toBe("0:00");
    expect(formatRecordingTime(65_000)).toBe("1:05");
    expect(formatRecordingTime(180_000)).toBe("3:00");
  });

  it("joins a spoken note to the page with one paragraph break", () => {
    expect(joinTranscript("", "I walked.")).toBe("I walked.");
    expect(joinTranscript("A day.", "I walked.")).toBe("A day.\n\nI walked.");
    expect(joinTranscript("A day.\n\n", "I walked.")).toBe("A day.\n\nI walked.");
  });

  it("removes silence cues but keeps real punctuation and paragraphs", () => {
    expect(normalizeTranscript("  [BLANK_AUDIO] I walked   today.\n\n\n\nThen I read.  ")).toBe(
      "I walked today.\n\nThen I read.",
    );
    expect(normalizeTranscript("[Music]")).toBe("");
  });

  it("turns microphone errors into plain language", () => {
    expect(microphoneErrorMessage(new DOMException("denied", "NotAllowedError"))).toMatch(/allow the microphone/i);
    expect(microphoneErrorMessage(new DOMException("missing", "NotFoundError"))).toMatch(/no microphone/i);
    expect(microphoneErrorMessage(new DOMException("busy", "NotReadableError"))).toMatch(/busy/i);
    expect(microphoneErrorMessage(new Error("unknown"))).toMatch(/could not open/i);
  });
});

describe("transcribeAudio", () => {
  it("posts the audio once and returns clean words", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ text: "  I walked before the light came up.  " }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const blob = audioBlob();
    await expect(transcribeAudio(blob, fetchImpl as unknown as typeof fetch)).resolves.toBe(
      "I walked before the light came up.",
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/transcribe");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "Content-Type": "audio/webm" });
    expect(init.body).toBe(blob);
  });

  it("turns a busy server into a plain message", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 429 }));
    await expect(transcribeAudio(audioBlob(), fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      code: "busy",
      message: expect.stringMatching(/busy/i),
    });
  });

  it("turns a missing server into a plain message", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 503 }));
    await expect(transcribeAudio(audioBlob(), fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      code: "unavailable",
    });
  });

  it("reports a recording with no words", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ text: "   " }), { status: 200 }));
    await expect(transcribeAudio(audioBlob(), fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      code: "empty",
    });
  });

  it("reports a network failure", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("network down");
    });
    await expect(transcribeAudio(audioBlob(), fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      code: "network",
    });
  });

  it("stops waiting when the request takes too long", async () => {
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
    );
    await expect(
      transcribeAudio(audioBlob(), fetchImpl as unknown as typeof fetch, 5),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("refuses an oversized blob before it reaches the network", async () => {
    const fetchImpl = vi.fn();
    const oversized = { size: MAX_AUDIO_BYTES + 1, type: "audio/webm" } as Blob;
    await expect(transcribeAudio(oversized, fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      code: "too-long",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses a transcript that is implausibly long", async () => {
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ text: "a".repeat(MAX_TRANSCRIPT_CHARS + 1) }), { status: 200 }),
    );
    await expect(transcribeAudio(audioBlob(), fetchImpl as unknown as typeof fetch)).rejects.toMatchObject({
      code: "invalid",
    });
  });
});
