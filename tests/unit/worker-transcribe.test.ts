import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_AUDIO_BYTES,
  MAX_TRANSCRIPT_CHARS,
  WHISPER_MODEL,
  audioBaseType,
  extractTranscript,
  handleTranscribe,
  isAllowedAudioType,
  looksLikeAudio,
  toBase64,
  withinTranscribeRateLimit,
} from "../../worker/transcribe";

const ROUTE = "https://morrow.example/api/transcribe";
const WEBM = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02, 0x03, 0x04]);

function audioRequest(
  overrides: { method?: string; headers?: Record<string, string>; body?: BodyInit | null } = {},
): Request {
  return new Request(ROUTE, {
    method: overrides.method ?? "POST",
    headers: {
      "content-type": "audio/webm",
      "cf-connecting-ip": `voice-${Math.random()}`,
      ...overrides.headers,
    },
    body: overrides.method === "GET" ? undefined : (overrides.body ?? WEBM),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("audio boundary helpers", () => {
  it("reads the media type without its codec parameters", () => {
    expect(audioBaseType("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(audioBaseType("  AUDIO/MP4 ; codecs=mp4a.40.2")).toBe("audio/mp4");
  });

  it("allows the containers a browser can record", () => {
    expect(isAllowedAudioType("audio/webm;codecs=opus")).toBe(true);
    expect(isAllowedAudioType("audio/mp4")).toBe(true);
    expect(isAllowedAudioType("audio/ogg;codecs=opus")).toBe(true);
    expect(isAllowedAudioType("text/plain")).toBe(false);
    expect(isAllowedAudioType("application/octet-stream")).toBe(false);
  });

  it("recognizes the first bytes of each allowed container", () => {
    expect(looksLikeAudio(WEBM, "audio/webm")).toBe(true);
    expect(looksLikeAudio(new TextEncoder().encode("OggS...."), "audio/ogg")).toBe(true);
    expect(looksLikeAudio(new Uint8Array([0, 0, 0, 0, 0x66, 0x74, 0x79, 0x70]), "audio/mp4")).toBe(true);
    expect(looksLikeAudio(new TextEncoder().encode("RIFF0000WAVE"), "audio/wav")).toBe(true);
    expect(looksLikeAudio(new TextEncoder().encode("ID3...."), "audio/mpeg")).toBe(true);
    expect(looksLikeAudio(new TextEncoder().encode("fLaC...."), "audio/flac")).toBe(true);
    expect(looksLikeAudio(new TextEncoder().encode("not audio"), "audio/webm")).toBe(false);
    expect(looksLikeAudio(new Uint8Array([0x1a, 0x45]), "audio/webm")).toBe(false);
  });

  it("encodes bytes as base64", () => {
    expect(toBase64(new TextEncoder().encode("hi"))).toBe("aGk=");
  });

  it("reads the text field when the model returns no segments", () => {
    expect(extractTranscript({ text: "  I walked today.  " })).toBe("I walked today.");
    expect(extractTranscript({ text: 42 })).toBe("");
    expect(extractTranscript({ segments: [] })).toBe("");
    expect(extractTranscript(null)).toBe("");
  });

  it("keeps spoken segments and drops the ones Whisper calls silence", () => {
    const result = {
      text: "I walked today. Thank you.",
      segments: [
        { text: " I walked today.", no_speech_prob: 0.01, avg_logprob: -0.2, compression_ratio: 1.2 },
        { text: " Thank you.", no_speech_prob: 0.92, avg_logprob: -0.4, compression_ratio: 1.1 },
      ],
    };
    expect(extractTranscript(result)).toBe("I walked today.");
  });

  it("drops repetitive and low-confidence segments", () => {
    const result = {
      segments: [
        { text: " I read for twenty minutes.", avg_logprob: -0.3, compression_ratio: 1.4 },
        { text: " I read for twenty minutes. I read for twenty minutes.", compression_ratio: 3.1 },
        { text: " mumbling under the noise", avg_logprob: -1.8 },
      ],
    };
    expect(extractTranscript(result)).toBe("I read for twenty minutes.");
  });

  it("returns nothing when every segment is silence", () => {
    const result = {
      text: "Thank you.",
      segments: [{ text: " Thank you.", no_speech_prob: 0.97 }],
    };
    expect(extractTranscript(result)).toBe("");
  });
});

describe("handleTranscribe", () => {
  it("refuses anything but POST", async () => {
    const response = await handleTranscribe(audioRequest({ method: "GET" }), {});
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("refuses another site's origin", async () => {
    const response = await handleTranscribe(
      audioRequest({ headers: { origin: "https://elsewhere.example" } }),
      { AI: { run: vi.fn() } },
    );
    expect(response.status).toBe(403);
  });

  it("refuses a body that is not audio", async () => {
    const response = await handleTranscribe(
      audioRequest({ headers: { "content-type": "text/plain" }, body: "hello" }),
      { AI: { run: vi.fn() } },
    );
    expect(response.status).toBe(415);
  });

  it("refuses a file whose bytes are not the declared container", async () => {
    const response = await handleTranscribe(
      audioRequest({ body: new TextEncoder().encode("not really webm") }),
      { AI: { run: vi.fn() } },
    );
    expect(response.status).toBe(415);
  });

  it("refuses an empty recording", async () => {
    const response = await handleTranscribe(audioRequest({ body: new Uint8Array() }), { AI: { run: vi.fn() } });
    expect(response.status).toBe(400);
  });

  it("refuses a recording over the size cap", async () => {
    const response = await handleTranscribe(
      audioRequest({ body: new Uint8Array(MAX_AUDIO_BYTES + 1) }),
      { AI: { run: vi.fn() } },
    );
    expect(response.status).toBe(413);
  });

  it("stops a streamed body over the cap even without content-length", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(MAX_AUDIO_BYTES));
        controller.enqueue(WEBM);
        controller.close();
      },
    });
    const request = new Request(ROUTE, {
      method: "POST",
      headers: { "content-type": "audio/webm", "cf-connecting-ip": `stream-${Math.random()}` },
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" });
    expect(request.headers.get("content-length")).toBeNull();

    const run = vi.fn();
    const response = await handleTranscribe(request, { AI: { run } });
    expect(response.status).toBe(413);
    expect(run).not.toHaveBeenCalled();
  });

  it("says plainly when Workers AI is not bound", async () => {
    const response = await handleTranscribe(audioRequest(), {});
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("not connected") });
  });

  it("transcribes with the fixed model and fixed options", async () => {
    const run = vi.fn(async () => ({ text: " I walked before the light came up. " }));
    const response = await handleTranscribe(audioRequest(), { AI: { run } });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ text: "I walked before the light came up." });

    expect(run).toHaveBeenCalledTimes(1);
    const [model, inputs] = run.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(model).toBe(WHISPER_MODEL);
    expect(inputs).toMatchObject({
      audio: "GkXfowECAwQ=",
      task: "transcribe",
      language: "en",
      vad_filter: true,
      beam_size: 5,
    });
    expect(Object.keys(inputs).sort()).toEqual([
      "audio",
      "beam_size",
      "hallucination_silence_threshold",
      "initial_prompt",
      "language",
      "log_prob_threshold",
      "no_speech_threshold",
      "task",
      "vad_filter",
    ]);
  });

  it("does not leak the model error to the browser", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const run = vi.fn(async () => {
      throw new Error("upstream detail with a key sk-123");
    });
    const response = await handleTranscribe(audioRequest(), { AI: { run } });
    expect(response.status).toBe(502);
    const body = await response.text();
    expect(body).not.toContain("sk-123");
    expect(body).not.toContain("upstream detail");
    expect(error).toHaveBeenCalled();
    expect(String(error.mock.calls)).not.toContain("GkXfowECAwQ=");
    error.mockRestore();
  });

  it("reports a recording with no words", async () => {
    const response = await handleTranscribe(audioRequest(), {
      AI: { run: vi.fn(async () => ({ text: "   " })) },
    });
    expect(response.status).toBe(422);
  });

  it("rejects a transcript that is too long", async () => {
    const response = await handleTranscribe(audioRequest(), {
      AI: { run: vi.fn(async () => ({ text: "a".repeat(MAX_TRANSCRIPT_CHARS + 1) })) },
    });
    expect(response.status).toBe(502);
  });

  it("returns 504 when the model takes too long", async () => {
    vi.useFakeTimers();
    const run = vi.fn(() => new Promise(() => undefined));
    const pending = handleTranscribe(audioRequest(), { AI: { run } });
    await vi.advanceTimersByTimeAsync(75_000);
    const response = await pending;
    expect(response.status).toBe(504);
  });

  it("softens a burst and then stops it", async () => {
    const ip = `burst-${Math.random()}`;
    const run = vi.fn(async () => ({ text: "A day." }));
    const now = Date.now();
    for (let index = 0; index < 12; index += 1) {
      expect(withinTranscribeRateLimit(ip, now)).toBe(true);
    }
    expect(withinTranscribeRateLimit(ip, now)).toBe(false);

    const response = await handleTranscribe(audioRequest({ headers: { "cf-connecting-ip": ip } }), { AI: { run } });
    expect(response.status).toBe(429);
    expect(run).not.toHaveBeenCalled();
  });
});
