/**
 * The AI route for Morrow's Cloudflare Worker.
 *
 * The browser posts the messages it wants read. This module validates the
 * request at the boundary, attaches the provider key (a Worker secret) and
 * forwards it server-to-server. The key never reaches the browser, and the
 * client cannot choose the model, enable streaming or add tools.
 */

import {
  createRateLimiter,
  isSameOrigin,
  json,
  logFailure,
  logWarning,
  withTimeout,
  type WorkersAiBinding,
} from "./http";

export { isSameOrigin };

export const UPSTREAM_URL = "https://api.numes.ai/api/v1/chat/completions";
export const DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash:free";
export const DEFAULT_BACKUP_MODEL = "@cf/google/gemma-4-26b-a4b-it";
export const MAX_BODY_CHARS = 48_000;
export const MAX_MESSAGE_CHARS = 24_000;
export const MAX_TOTAL_CHARS = 40_000;
export const MAX_MESSAGES = 6;
export const MAX_TOKENS = 4200;
export const UPSTREAM_TIMEOUT_MS = 18_000;
export const BACKUP_TIMEOUT_MS = 18_000;
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 10 * 60_000;

export interface AiEnv {
  NUMES_API_KEY?: string;
  NUMES_MODEL?: string;
  AI?: WorkersAiBinding;
  WORKERS_AI_MODEL?: string;
}

type Role = "system" | "user";

interface ChatMessage {
  role: Role;
  content: string;
}

export interface SanitizedAiRequest {
  messages: ChatMessage[];
  maxTokens: number;
}

export type SanitizeResult =
  | { ok: true; value: SanitizedAiRequest }
  | { ok: false; status: number; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Keeps only the fields the reader needs. Everything else the client sent is
 * dropped, so a modified browser cannot ask for tools, streaming or a
 * different model.
 */
export function sanitizeAiRequest(raw: unknown): SanitizeResult {
  if (!isRecord(raw)) {
    return { ok: false, status: 400, message: "The request body must be an object." };
  }
  if (!Array.isArray(raw.messages) || raw.messages.length === 0) {
    return { ok: false, status: 400, message: "The request needs at least one message." };
  }
  if (raw.messages.length > MAX_MESSAGES) {
    return { ok: false, status: 400, message: "The request has too many messages." };
  }

  const messages: ChatMessage[] = [];
  let total = 0;
  for (const item of raw.messages) {
    if (!isRecord(item)) {
      return { ok: false, status: 400, message: "Each message must be an object." };
    }
    const role = item.role;
    const content = item.content;
    if (role !== "system" && role !== "user") {
      return { ok: false, status: 400, message: "Only system and user messages are allowed." };
    }
    if (typeof content !== "string" || !content.trim()) {
      return { ok: false, status: 400, message: "Each message needs text." };
    }
    if (content.length > MAX_MESSAGE_CHARS) {
      return { ok: false, status: 413, message: "A message is too long for the reader." };
    }
    total += content.length;
    if (total > MAX_TOTAL_CHARS) {
      return { ok: false, status: 413, message: "The request is too long for the reader." };
    }
    messages.push({ role, content });
  }
  if (!messages.some((message) => message.role === "user")) {
    return { ok: false, status: 400, message: "The request needs a user message." };
  }

  const requested = typeof raw.max_tokens === "number" && Number.isFinite(raw.max_tokens) ? raw.max_tokens : MAX_TOKENS;
  const maxTokens = Math.min(Math.max(Math.floor(requested), 1), MAX_TOKENS);
  return { ok: true, value: { messages, maxTokens } };
}

export const withinRateLimit = createRateLimiter(RATE_LIMIT, RATE_WINDOW_MS);

type PrimaryResult = { ok: true; body: string } | { ok: false; status: number; code: string };

async function callPrimary(key: string, model: string, clean: SanitizedAiRequest): Promise<PrimaryResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const upstream = await fetch(UPSTREAM_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        accept: "application/json",
        "user-agent": "Morrow/0.1",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: clean.maxTokens,
        // The free model defaults to a high reasoning budget, which makes
        // the provider reject ordinary reads as capacity-exhausted. The
        // reader needs a short JSON answer, not a chain of thought.
        reasoning: { effort: "none" },
        messages: clean.messages,
      }),
      signal: controller.signal,
    });

    const body = await upstream.text();
    if (!upstream.ok) {
      logFailure("ai.upstream.rejected", `status=${upstream.status}`);
      return {
        ok: false,
        status: upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : upstream.status,
        code: `status=${upstream.status}`,
      };
    }
    const upstreamType = upstream.headers.get("content-type") ?? "";
    if (!upstreamType.toLowerCase().includes("application/json")) {
      logFailure("ai.upstream.not-json", `status=${upstream.status}`);
      return { ok: false, status: 502, code: "not-json" };
    }
    return { ok: true, body };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    logFailure(aborted ? "ai.upstream.timeout" : "ai.upstream.failed", aborted ? "timeout" : "network");
    return { ok: false, status: aborted ? 504 : 502, code: aborted ? "timeout" : "network" };
  } finally {
    clearTimeout(timer);
  }
}

function textFromWorkersAi(result: unknown): string {
  if (!isRecord(result)) return "";
  if (typeof result.response === "string") return result.response.trim();
  const choices = result.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0];
    if (isRecord(first) && isRecord(first.message) && typeof first.message.content === "string") {
      return first.message.content.trim();
    }
  }
  return "";
}

/**
 * The backup model runs on Cloudflare, so the reader still answers when the
 * primary provider is at capacity. It receives the same capped messages and
 * returns text in the same shape the browser already parses.
 */
async function callBackup(env: AiEnv, messages: ChatMessage[], maxTokens: number): Promise<string | null> {
  if (!env.AI) return null;
  const model = env.WORKERS_AI_MODEL?.trim() || DEFAULT_BACKUP_MODEL;
  try {
    const result = await withTimeout(
      env.AI.run(model, {
        messages,
        max_tokens: Math.min(maxTokens, 2800),
        temperature: 0.2,
        chat_template_kwargs: { enable_thinking: false },
      }),
      BACKUP_TIMEOUT_MS,
    );
    const content = textFromWorkersAi(result);
    if (!content) {
      logFailure("ai.backup.empty", "empty");
      return null;
    }
    return content;
  } catch (error) {
    logFailure("ai.backup.failed", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

export async function handleAi(request: Request, env: AiEnv): Promise<Response> {
  if (request.method !== "POST") {
    return json({ error: "Use POST for the AI reader." }, 405, { allow: "POST" });
  }
  if (!isSameOrigin(request)) {
    return json({ error: "This route only answers its own site." }, 403);
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Send JSON to the AI reader." }, 415);
  }

  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (!withinRateLimit(ip)) {
    return json({ error: "The AI reader is at capacity right now." }, 429, { "retry-after": "600" });
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_CHARS * 2) {
    return json({ error: "The request is too long for the reader." }, 413);
  }
  const text = await request.text().catch(() => "");
  if (!text || text.length > MAX_BODY_CHARS) {
    return json({ error: "The request is too long for the reader." }, 413);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: "The request body is not valid JSON." }, 400);
  }

  const clean = sanitizeAiRequest(raw);
  if (!clean.ok) {
    return json({ error: clean.message }, clean.status);
  }

  const key = env.NUMES_API_KEY?.trim();
  const primary = key ? await callPrimary(key, env.NUMES_MODEL?.trim() || DEFAULT_MODEL, clean.value) : null;
  if (primary?.ok) {
    return new Response(primary.body, {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  const backup = await callBackup(env, clean.value.messages, clean.value.maxTokens);
  if (backup) {
    logWarning("ai.backup.used", primary ? primary.code : "no-primary-key");
    return json({ choices: [{ message: { role: "assistant", content: backup } }] }, 200);
  }

  if (!key) {
    return json({ error: "The AI reader is not connected on this server." }, 503);
  }
  if (!primary) {
    return json({ error: "The AI reader is unavailable right now." }, 502);
  }
  return json(
    { error: primary.status === 504 ? "The AI reader took too long." : "The AI reader is unavailable right now." },
    primary.status,
  );
}
