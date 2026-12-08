import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_MESSAGES,
  MAX_TOKENS,
  handleAi,
  isSameOrigin,
  sanitizeAiRequest,
  withinRateLimit,
} from "../../worker/ai";

const readerBody = {
  model: "some/other-model",
  stream: true,
  tools: [{ type: "function" }],
  temperature: 1,
  max_tokens: 99_000,
  messages: [
    { role: "system", content: "You are Morrow's reader." },
    { role: "user", content: "<entry>I walked today.</entry>" },
  ],
};

describe("sanitizeAiRequest", () => {
  it("keeps the messages and caps the token budget", () => {
    const result = sanitizeAiRequest(readerBody);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.messages).toHaveLength(2);
    expect(result.value.maxTokens).toBe(MAX_TOKENS);
  });

  it("drops model, streaming, tools and every other client field", () => {
    const result = sanitizeAiRequest(readerBody);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.value).sort()).toEqual(["maxTokens", "messages"]);
    expect(JSON.stringify(result.value)).not.toContain("some/other-model");
    expect(JSON.stringify(result.value)).not.toContain("function");
  });

  it("rejects a body that is not an object", () => {
    expect(sanitizeAiRequest("hello")).toMatchObject({ ok: false, status: 400 });
    expect(sanitizeAiRequest(null)).toMatchObject({ ok: false, status: 400 });
    expect(sanitizeAiRequest([])).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects a request without a user message", () => {
    expect(sanitizeAiRequest({ messages: [{ role: "system", content: "Only rules." }] })).toMatchObject({
      ok: false,
      status: 400,
    });
  });

  it("rejects unknown roles and empty text", () => {
    expect(sanitizeAiRequest({ messages: [{ role: "assistant", content: "Hi." }] })).toMatchObject({
      ok: false,
      status: 400,
    });
    expect(sanitizeAiRequest({ messages: [{ role: "user", content: "   " }] })).toMatchObject({
      ok: false,
      status: 400,
    });
  });

  it("rejects too many messages and oversized text", () => {
    const many = Array.from({ length: MAX_MESSAGES + 1 }, () => ({ role: "user", content: "A day." }));
    expect(sanitizeAiRequest({ messages: many })).toMatchObject({ ok: false, status: 400 });
    expect(
      sanitizeAiRequest({ messages: [{ role: "user", content: "a".repeat(24_001) }] }),
    ).toMatchObject({ ok: false, status: 413 });
  });
});

describe("isSameOrigin", () => {
  it("allows a request with no Origin header", () => {
    expect(isSameOrigin(new Request("https://morrow.example/api/ai/chat/completions", { method: "POST" }))).toBe(true);
  });

  it("allows the site's own origin", () => {
    const request = new Request("https://morrow.example/api/ai/chat/completions", {
      method: "POST",
      headers: { origin: "https://morrow.example" },
    });
    expect(isSameOrigin(request)).toBe(true);
  });

  it("refuses another site", () => {
    const request = new Request("https://morrow.example/api/ai/chat/completions", {
      method: "POST",
      headers: { origin: "https://not-morrow.example" },
    });
    expect(isSameOrigin(request)).toBe(false);
  });
});

describe("withinRateLimit", () => {
  it("allows a burst and then stops it", () => {
    const key = `test-${Math.random()}`;
    for (let index = 0; index < 30; index += 1) {
      expect(withinRateLimit(key, 1_000)).toBe(true);
    }
    expect(withinRateLimit(key, 1_000)).toBe(false);
  });

  it("opens again after the window", () => {
    const key = `test-${Math.random()}`;
    expect(withinRateLimit(key, 1_000)).toBe(true);
    expect(withinRateLimit(key, 1_000)).toBe(true);
    expect(withinRateLimit(key, 1_000 + 10 * 60_000 + 1)).toBe(true);
  });
});

const ROUTE = "https://morrow.example/api/ai/chat/completions";

function readerRequest(overrides: { method?: string; headers?: Record<string, string>; body?: unknown } = {}): Request {
  return new Request(ROUTE, {
    method: overrides.method ?? "POST",
    headers: {
      "content-type": "application/json",
      "cf-connecting-ip": `test-${Math.random()}`,
      ...overrides.headers,
    },
    body: overrides.method === "GET" ? undefined : JSON.stringify(overrides.body ?? readerBody),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("handleAi", () => {
  it("refuses anything but POST", async () => {
    const response = await handleAi(readerRequest({ method: "GET" }), { NUMES_API_KEY: "key" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("refuses another site's origin", async () => {
    const response = await handleAi(readerRequest({ headers: { origin: "https://elsewhere.example" } }), {
      NUMES_API_KEY: "key",
    });
    expect(response.status).toBe(403);
  });

  it("refuses a body that is not JSON", async () => {
    const response = await handleAi(
      readerRequest({ headers: { "content-type": "text/plain" } }),
      { NUMES_API_KEY: "key" },
    );
    expect(response.status).toBe(415);
  });

  it("says plainly when the server has no key", async () => {
    const response = await handleAi(readerRequest(), {});
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("not connected") });
  });

  it("forwards only the sanitized request and the server key", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '{"habits":[]}' } }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchImpl);

    const response = await handleAi(readerRequest({ headers: { origin: "https://morrow.example" } }), {
      NUMES_API_KEY: "secret-key",
    });

    expect(response.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.numes.ai/api/v1/chat/completions");
    expect(init.headers).toMatchObject({ authorization: "Bearer secret-key" });
    const sent = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(sent.model).toBe("deepseek/deepseek-v4.1-flash:free");
    expect(sent.max_tokens).toBe(MAX_TOKENS);
    expect(sent.reasoning).toEqual({ effort: "none" });
    expect(sent).not.toHaveProperty("stream");
    expect(sent).not.toHaveProperty("tools");
    expect(JSON.stringify(sent)).not.toContain("some/other-model");
  });

  it("does not pass a provider error body through to the browser", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ error: { message: "upstream detail with a key sk-123" } }), {
          status: 401,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    const response = await handleAi(readerRequest(), { NUMES_API_KEY: "secret-key" });
    expect(response.status).toBe(401);
    const text = await response.text();
    expect(text).not.toContain("sk-123");
    expect(text).not.toContain("upstream detail");
  });

  it("uses the Cloudflare backup when the primary is at capacity", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 429, headers: { "content-type": "application/json" } })),
    );
    const run = vi.fn(async () => ({ response: '{"habits":[]}' }));
    const response = await handleAi(readerRequest(), {
      NUMES_API_KEY: "secret-key",
      AI: { run },
    });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      choices: [{ message: { content: '{"habits":[]}' } }],
    });
    expect(run).toHaveBeenCalledTimes(1);
    const [model, inputs] = run.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(model).toBe("@cf/google/gemma-4-26b-a4b-it");
    expect(inputs).toMatchObject({ max_tokens: 2800, temperature: 0.2 });
    expect(JSON.stringify(inputs)).toContain("walked");
  });

  it("uses the backup even when no provider key is set", async () => {
    const run = vi.fn(async () => ({ response: '{"habits":[]}' }));
    const response = await handleAi(readerRequest(), { AI: { run } });
    expect(response.status).toBe(200);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("does not call the backup when the primary answers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    const run = vi.fn(async () => ({ response: "not used" }));
    const response = await handleAi(readerRequest(), { NUMES_API_KEY: "secret-key", AI: { run } });
    expect(response.status).toBe(200);
    expect(run).not.toHaveBeenCalled();
  });

  it("returns the primary failure when the backup fails too", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 429, headers: { "content-type": "application/json" } })),
    );
    const run = vi.fn(async () => {
      throw new Error("backup down");
    });
    const response = await handleAi(readerRequest(), { NUMES_API_KEY: "secret-key", AI: { run } });
    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining("unavailable") });
  });

  it("returns 504 when the provider takes too long", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const error = new Error("aborted");
        error.name = "AbortError";
        throw error;
      }),
    );
    const response = await handleAi(readerRequest(), { NUMES_API_KEY: "secret-key" });
    expect(response.status).toBe(504);
  });
});
