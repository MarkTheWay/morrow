/**
 * The voice route for Morrow's Cloudflare Worker.
 *
 * The browser posts one audio blob. This module checks the boundary, turns
 * the audio into base64 and asks Cloudflare's Whisper model for plain text.
 * Audio is never written to storage, logs or a response; only the transcript
 * travels back to the browser.
 */

import {
  createRateLimiter,
  isSameOrigin,
  json,
  logFailure,
  withTimeout,
  type WorkersAiBinding,
} from "./http";

export const WHISPER_MODEL = "@cf/openai/whisper-large-v3-turbo";
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const MAX_TRANSCRIPT_CHARS = 20_000;
export const TRANSCRIBE_TIMEOUT_MS = 75_000;
const RATE_LIMIT = 12;
const RATE_WINDOW_MS = 10 * 60_000;

export interface TranscribeEnv {
  AI?: WorkersAiBinding;
  WHISPER_MODEL?: string;
}

export const withinTranscribeRateLimit = createRateLimiter(RATE_LIMIT, RATE_WINDOW_MS);

const AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "audio/flac",
]);

export function audioBaseType(contentType: string): string {
  return contentType.split(";")[0].trim().toLowerCase();
}

export function isAllowedAudioType(contentType: string): boolean {
  return AUDIO_TYPES.has(audioBaseType(contentType));
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  let out = "";
  for (let index = start; index < start + length && index < bytes.length; index += 1) {
    out += String.fromCharCode(bytes[index]);
  }
  return out;
}

/**
 * A browser sends a real container, not a renamed file. Checking the first
 * bytes keeps arbitrary uploads out of the model without decoding the audio.
 */
export function looksLikeAudio(bytes: Uint8Array, contentType: string): boolean {
  if (bytes.length < 4) return false;
  const type = audioBaseType(contentType);
  switch (type) {
    case "audio/webm":
      return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
    case "audio/ogg":
      return ascii(bytes, 0, 4) === "OggS";
    case "audio/mp4":
    case "audio/x-m4a":
    case "audio/m4a":
      return ascii(bytes, 4, 4) === "ftyp";
    case "audio/wav":
    case "audio/x-wav":
      return ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WAVE";
    case "audio/mpeg":
      return ascii(bytes, 0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    case "audio/aac":
      return bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0;
    case "audio/flac":
      return ascii(bytes, 0, 4) === "fLaC";
    default:
      return false;
  }
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

/**
 * A declared Content-Length can be absent or wrong. Reading the stream with a
 * ceiling keeps an oversized upload from turning into an oversized allocation.
 */
async function readCapped(
  request: Request,
  limit: number,
): Promise<Uint8Array | "too-large" | null> {
  const body = request.body;
  if (!body) return null;
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel().catch(() => undefined);
        return "too-large";
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  if (total === 0) return null;
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

interface WhisperSegment {
  text?: unknown;
  no_speech_prob?: unknown;
  avg_logprob?: unknown;
  compression_ratio?: unknown;
}

/**
 * Whisper marks a stretch it thinks is not speech, and a segment that repeats
 * itself with low confidence. Those are the segments that invent sentences
 * from a silent tail. Dropping them keeps the real words; the complete `text`
 * field is used only when no segments came back.
 */
function isSpokenSegment(segment: WhisperSegment): boolean {
  if (typeof segment.text !== "string" || !segment.text.trim()) return false;
  const noSpeech = segment.no_speech_prob;
  if (typeof noSpeech === "number" && noSpeech > 0.6) return false;
  const compression = segment.compression_ratio;
  if (typeof compression === "number" && compression > 2.4) return false;
  const logprob = segment.avg_logprob;
  if (typeof logprob === "number" && logprob < -1) return false;
  return true;
}

export function extractTranscript(result: unknown): string {
  if (typeof result !== "object" || result === null) return "";
  const { segments, text } = result as { segments?: unknown; text?: unknown };

  if (Array.isArray(segments) && segments.length > 0) {
    return segments
      .filter((segment): segment is WhisperSegment => typeof segment === "object" && segment !== null)
      .filter(isSpokenSegment)
      .map((segment) => (segment.text as string).trim())
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
  }

  return typeof text === "string" ? text.trim() : "";
}

export async function handleTranscribe(request: Request, env: TranscribeEnv): Promise<Response> {
  if (request.method !== "POST") {
    return json({ error: "Use POST for transcription." }, 405, { allow: "POST" });
  }
  if (!isSameOrigin(request)) {
    return json({ error: "This route only answers its own site." }, 403);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!isAllowedAudioType(contentType)) {
    return json({ error: "Send an audio recording to the transcriber." }, 415);
  }

  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (!withinTranscribeRateLimit(ip)) {
    return json({ error: "The transcriber is at capacity right now." }, 429, { "retry-after": "600" });
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_AUDIO_BYTES) {
    return json({ error: "That recording is too long for the transcriber." }, 413);
  }

  const read = await readCapped(request, MAX_AUDIO_BYTES);
  if (read === "too-large") {
    return json({ error: "That recording is too long for the transcriber." }, 413);
  }
  if (!read) {
    return json({ error: "The recording was empty." }, 400);
  }

  const bytes = read;
  if (!looksLikeAudio(bytes, contentType)) {
    return json({ error: "That file is not an audio recording." }, 415);
  }

  if (!env.AI) {
    return json({ error: "The transcriber is not connected on this server." }, 503);
  }

  const model = env.WHISPER_MODEL?.trim() || WHISPER_MODEL;
  try {
    const result = await withTimeout(
      env.AI.run(model, {
        audio: toBase64(bytes),
        task: "transcribe",
        language: "en",
        vad_filter: true,
        beam_size: 5,
        initial_prompt: "A personal journal entry in everyday English.",
        // A long tail of silence is the usual source of invented sentences.
        // Skipping it, and refusing low-confidence segments, keeps the words
        // tied to the recording instead of to the model's habits.
        hallucination_silence_threshold: 1.5,
        no_speech_threshold: 0.8,
        log_prob_threshold: -0.5,
      }),
      TRANSCRIBE_TIMEOUT_MS,
    );
    const text = extractTranscript(result);
    if (!text) {
      return json({ error: "No words were heard in that recording." }, 422);
    }
    if (text.length > MAX_TRANSCRIPT_CHARS) {
      logFailure("voice.transcribe.too-long", `chars=${text.length}`);
      return json({ error: "The transcription came back too long." }, 502);
    }
    return json({ text }, 200);
  } catch (error) {
    const timeout = error instanceof Error && error.message === "timeout";
    logFailure(
      timeout ? "voice.transcribe.timeout" : "voice.transcribe.failed",
      timeout ? "timeout" : error instanceof Error ? error.name : "unknown",
    );
    return json(
      { error: timeout ? "The transcriber took too long." : "The transcriber had a problem." },
      timeout ? 504 : 502,
    );
  }
}
