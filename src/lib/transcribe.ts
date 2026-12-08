/**
 * The browser side of voice notes. It owns the recording limits, the audio
 * MIME choice, the request to the Worker and the plain-language failures.
 * Nothing here stores audio; the blob lives in memory only while the panel is
 * open and is dropped when the words are added to the page.
 */

export const TRANSCRIBE_PATH = "/api/transcribe";
export const MAX_RECORDING_MS = 3 * 60_000;
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const MAX_TRANSCRIPT_CHARS = 20_000;
export const TRANSCRIBE_TIMEOUT_MS = 90_000;

export type TranscribeFailureCode =
  | "unsupported"
  | "permission"
  | "empty"
  | "too-long"
  | "busy"
  | "timeout"
  | "network"
  | "unavailable"
  | "invalid";

export class TranscribeError extends Error {
  code: TranscribeFailureCode;

  constructor(code: TranscribeFailureCode, message: string) {
    super(message);
    this.name = "TranscribeError";
    this.code = code;
  }
}

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

export function chooseAudioMimeType(isSupported: (type: string) => boolean): string {
  return MIME_CANDIDATES.find((type) => isSupported(type)) ?? "";
}

export function pickAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "";
  }
  return chooseAudioMimeType((type) => MediaRecorder.isTypeSupported(type));
}

export function isVoiceSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== "undefined"
  );
}

const NON_SPEECH_CUES = /\[(?:blank_audio|music|silence|applause|inaudible|no speech)\]/gi;

/**
 * Whisper sometimes marks silence with a bracketed cue. Those cues are not
 * words the writer said, so they are removed; real punctuation and paragraph
 * breaks stay.
 */
export function normalizeTranscript(raw: string): string {
  return raw
    .replace(NON_SPEECH_CUES, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function formatRecordingTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function joinTranscript(existing: string, addition: string): string {
  const left = existing.trimEnd();
  const right = addition.trim();
  if (!left) return right;
  if (!right) return existing;
  return `${left}\n\n${right}`;
}

export function microphoneErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "Morrow could not use the microphone. Allow the microphone in this browser, then try again.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "No microphone was found. You can type instead.";
    }
    if (error.name === "NotReadableError" || error.name === "TrackStartError") {
      return "The microphone is busy in another app. Close it and try again.";
    }
  }
  return "Morrow could not open the microphone. Check the browser's permission and try again.";
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

function friendlyStatus(status: number): TranscribeError {
  if (status === 413) {
    return new TranscribeError("too-long", "That recording is too long. Keep it under three minutes.");
  }
  if (status === 415) {
    return new TranscribeError("unsupported", "That audio format is not supported here. You can type instead.");
  }
  if (status === 422) {
    return new TranscribeError("empty", "No words came back. Try again, a little closer to the microphone.");
  }
  if (status === 429) {
    return new TranscribeError("busy", "The transcriber is busy right now. Wait a moment and try again.");
  }
  if (status === 503) {
    return new TranscribeError("unavailable", "The transcriber is not connected on this server. You can type instead.");
  }
  if (status === 504) {
    return new TranscribeError("timeout", "The transcriber took too long. Your recording is still here; try again.");
  }
  if (status >= 500) {
    return new TranscribeError("network", "The transcriber had a problem. Your recording is still here; try again.");
  }
  return new TranscribeError("invalid", "The recording could not be read. Try again.");
}

export async function transcribeAudio(
  audio: Blob,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = TRANSCRIBE_TIMEOUT_MS,
): Promise<string> {
  if (!audio || audio.size === 0) {
    throw new TranscribeError("empty", "The recording was empty. Try again.");
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    throw new TranscribeError("too-long", "That recording is too long. Keep it under three minutes.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetchImpl(TRANSCRIBE_PATH, {
        method: "POST",
        headers: { "Content-Type": audio.type || "audio/webm" },
        body: audio,
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        throw new TranscribeError("timeout", "The transcriber took too long. Your recording is still here; try again.");
      }
      throw new TranscribeError("network", "The transcriber could not be reached. Check your connection and try again.");
    }

    if (!response.ok) {
      throw friendlyStatus(response.status);
    }

    const payload = (await response.json().catch(() => null)) as { text?: unknown } | null;
    const text = typeof payload?.text === "string" ? normalizeTranscript(payload.text) : "";
    if (!text) {
      throw new TranscribeError("empty", "No words came back. Try again, a little closer to the microphone.");
    }
    if (text.length > MAX_TRANSCRIPT_CHARS) {
      throw new TranscribeError("invalid", "The transcription came back too long. Try a shorter recording.");
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}
