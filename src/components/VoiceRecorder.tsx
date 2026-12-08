import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { logEvent } from "../lib/log";
import {
  MAX_RECORDING_MS,
  TranscribeError,
  formatRecordingTime,
  isVoiceSupported,
  microphoneErrorMessage,
  pickAudioMimeType,
  transcribeAudio,
  type TranscribeFailureCode,
} from "../lib/transcribe";

type Phase = "idle" | "requesting" | "recording" | "paused" | "transcribing" | "review" | "error";
type ErrorKind = "permission" | "transcribe" | "unsupported";

const MAX_LABEL = formatRecordingTime(MAX_RECORDING_MS);

function createRecorder(media: MediaStream, mime: string): MediaRecorder {
  if (mime) {
    try {
      return new MediaRecorder(media, { mimeType: mime, audioBitsPerSecond: 64_000 });
    } catch {
      // Some browsers reject a bitrate hint but accept the container.
    }
    try {
      return new MediaRecorder(media, { mimeType: mime });
    } catch {
      // Fall through to the browser's default recorder.
    }
  }
  return new MediaRecorder(media);
}

/**
 * The live waveform is drawn from the microphone stream itself. It is
 * decorative, so it is hidden from assistive technology; the timer and the
 * phase text carry the same information as words.
 */
function VoiceWave({ stream, paused }: { stream: MediaStream | null; paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !stream) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const surface: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;

    let frame = 0;
    let closed = false;
    let audio: AudioContext | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    let analyser: AnalyserNode | null = null;
    let data: Uint8Array<ArrayBuffer> | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const AudioCtor =
      (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (AudioCtor) {
      try {
        audio = new AudioCtor();
        source = audio.createMediaStreamSource(stream);
        analyser = audio.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);
        data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        void audio.resume();
      } catch {
        audio = null;
        source = null;
        analyser = null;
        data = null;
      }
    }

    function resize() {
      const rect = surface.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      const rect = surface.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      ctx.clearRect(0, 0, width, height);

      const bars = Math.max(20, Math.min(56, Math.floor(width / 7)));
      const step = width / bars;
      const center = height / 2;
      const flat = pausedRef.current;
      if (!flat && analyser && data) analyser.getByteFrequencyData(data);

      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(2, Math.min(4, step * 0.28));
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, "rgba(113, 1, 255, 0.45)");
      gradient.addColorStop(0.5, "rgba(172, 84, 255, 0.95)");
      gradient.addColorStop(1, "rgba(255, 252, 246, 0.55)");
      ctx.strokeStyle = gradient;

      for (let index = 0; index < bars; index += 1) {
        let level = 0;
        if (!flat && data) {
          const dataIndex = Math.min(data.length - 1, Math.floor((index / bars) * data.length));
          level = Math.pow(data[dataIndex] / 255, 1.35);
        }
        const amplitude = flat ? 1.5 : 2 + level * height * 0.42;
        const x = step * (index + 0.5);
        ctx.beginPath();
        ctx.moveTo(x, center - amplitude);
        ctx.lineTo(x, center + amplitude);
        ctx.stroke();
      }
    }

    function loop() {
      if (closed) return;
      draw();
      frame = window.requestAnimationFrame(loop);
    }

    resize();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            resize();
            if (reduced) draw();
          });
    observer?.observe(canvas);
    if (reduced) draw();
    else loop();

    return () => {
      closed = true;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      try {
        source?.disconnect();
      } catch {
        // The stream may already be closed.
      }
      if (audio && audio.state !== "closed") {
        void audio.close().catch(() => undefined);
      }
    };
  }, [stream]);

  return <canvas ref={canvasRef} className="voice__canvas" aria-hidden="true" />;
}

export function VoiceRecorder({
  existingText,
  onInsert,
  onClose,
}: {
  existingText: string;
  onInsert: (text: string, mode: "append" | "replace") => void;
  onClose: (returnTo?: "mic" | "composer") => void;
}) {
  const [supported] = useState(() => isVoiceSupported());
  const [phase, setPhase] = useState<Phase>(supported ? "idle" : "error");
  const [error, setError] = useState(supported ? "" : "This browser cannot record audio. You can type instead.");
  const [errorKind, setErrorKind] = useState<ErrorKind>(supported ? "transcribe" : "unsupported");
  const [failureCode, setFailureCode] = useState<TranscribeFailureCode | "">("");
  const [elapsed, setElapsed] = useState(0);
  const [draft, setDraft] = useState("");
  const [replaceArmed, setReplaceArmed] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const draftRef = useRef<HTMLTextAreaElement | null>(null);
  const mountedRef = useRef(true);
  const cancelledRef = useRef(false);
  const startingRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<Blob | null>(null);
  const timerRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const accumulatedRef = useRef(0);

  useEffect(() => {
    if (phase !== "review") return;
    const frame = window.requestAnimationFrame(() => draftRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  useEffect(() => {
    mountedRef.current = true;
    cancelledRef.current = false;
    return () => {
      mountedRef.current = false;
      cancelledRef.current = true;
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = 0;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // The recorder may already have stopped.
        }
      }
      recorderRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  function stopTimer() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = 0;
    }
  }

  function readElapsed(): number {
    return accumulatedRef.current + (startedAtRef.current === null ? 0 : performance.now() - startedAtRef.current);
  }

  function stopStream() {
    const media = streamRef.current;
    streamRef.current = null;
    media?.getTracks().forEach((track) => track.stop());
    if (mountedRef.current) setStream(null);
  }

  function startTimer() {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      const ms = readElapsed();
      if (mountedRef.current) setElapsed(ms);
      if (ms >= MAX_RECORDING_MS) stopRecording();
    }, 200);
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    if (startedAtRef.current !== null) {
      accumulatedRef.current += performance.now() - startedAtRef.current;
      startedAtRef.current = null;
    }
    stopTimer();
    setElapsed(accumulatedRef.current);
    setPhase("transcribing");
    try {
      recorder.stop();
    } catch {
      stopStream();
      setErrorKind("transcribe");
      setError("The recording could not be finished. Try again.");
      setPhase("error");
    }
  }

  function pauseRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "recording") return;
    try {
      recorder.pause();
    } catch {
      return;
    }
    if (startedAtRef.current !== null) {
      accumulatedRef.current += performance.now() - startedAtRef.current;
      startedAtRef.current = null;
    }
    stopTimer();
    setElapsed(accumulatedRef.current);
    setPhase("paused");
  }

  function resumeRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "paused") return;
    try {
      recorder.resume();
    } catch {
      return;
    }
    startedAtRef.current = performance.now();
    setPhase("recording");
    startTimer();
  }

  async function runTranscription(blob: Blob) {
    if (!mountedRef.current) return;
    setPhase("transcribing");
    setError("");
    setFailureCode("");
    try {
      const text = await transcribeAudio(blob);
      if (!mountedRef.current) return;
      audioRef.current = null;
      setDraft(text);
      setPhase("review");
    } catch (caught) {
      if (!mountedRef.current) return;
      const code = caught instanceof TranscribeError ? caught.code : "invalid";
      setErrorKind("transcribe");
      setFailureCode(code);
      setError(
        caught instanceof TranscribeError
          ? caught.message
          : "The transcriber could not be reached. Your recording is still here; try again.",
      );
      setPhase("error");
      logEvent("warn", "voice.transcribe.failed", code);
    }
  }

  async function startRecording() {
    if (startingRef.current) return;
    if (phase === "requesting" || phase === "recording" || phase === "paused" || phase === "transcribing") return;
    startingRef.current = true;
    try {
      if (!supported) {
        setErrorKind("unsupported");
        setError("This browser cannot record audio. You can type instead.");
        setPhase("error");
        return;
      }

      cancelledRef.current = false;
      stopTimer();
      stopStream();
      audioRef.current = null;
      chunksRef.current = [];
      accumulatedRef.current = 0;
      startedAtRef.current = null;
      setElapsed(0);
      setDraft("");
      setReplaceArmed(false);
      setError("");
      setFailureCode("");
      setErrorKind("transcribe");
      setPhase("requesting");

      let media: MediaStream;
      try {
        media = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (caught) {
        if (!mountedRef.current || cancelledRef.current) return;
        setErrorKind("permission");
        setError(microphoneErrorMessage(caught));
        setPhase("error");
        logEvent("warn", "voice.microphone.failed", caught instanceof Error ? caught.name : "unknown");
        return;
      }

      if (!mountedRef.current || cancelledRef.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = media;
      setStream(media);
      const mime = pickAudioMimeType();
      let recorder: MediaRecorder;
      try {
        recorder = createRecorder(media, mime);
      } catch (caught) {
        stopStream();
        setErrorKind("unsupported");
        setError("This browser could not start a recording. You can type instead.");
        setPhase("error");
        logEvent("warn", "voice.recorder.failed", caught instanceof Error ? caught.name : "unknown");
        return;
      }

      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        if (!mountedRef.current) return;
        cancelledRef.current = true;
        stopTimer();
        stopStream();
        setErrorKind("transcribe");
        setError("The recording stopped unexpectedly. Try again.");
        setPhase("error");
        logEvent("warn", "voice.recording.failed", "recorder");
      };
      recorder.onstop = () => {
        stopTimer();
        const chunks = chunksRef.current;
        chunksRef.current = [];
        stopStream();
        if (cancelledRef.current || !mountedRef.current) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || mime || "audio/webm" });
        audioRef.current = blob;
        if (!blob.size) {
          setErrorKind("transcribe");
          setError("The recording was empty. Try again.");
          setPhase("error");
          return;
        }
        void runTranscription(blob);
      };

      try {
        recorder.start(1000);
      } catch (caught) {
        stopStream();
        recorderRef.current = null;
        setErrorKind("unsupported");
        setError("This browser could not start a recording. You can type instead.");
        setPhase("error");
        logEvent("warn", "voice.recorder.start-failed", caught instanceof Error ? caught.name : "unknown");
        return;
      }

      startedAtRef.current = performance.now();
      accumulatedRef.current = 0;
      setPhase("recording");
      startTimer();
    } finally {
      startingRef.current = false;
    }
  }

  function recordAgain() {
    cancelledRef.current = true;
    stopTimer();
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // Already stopped.
      }
    }
    stopStream();
    audioRef.current = null;
    chunksRef.current = [];
    accumulatedRef.current = 0;
    startedAtRef.current = null;
    setElapsed(0);
    setDraft("");
    setReplaceArmed(false);
    setError("");
    setFailureCode("");
    setPhase("idle");
  }

  function cancelAndClose() {
    cancelledRef.current = true;
    stopTimer();
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // Already stopped.
      }
    }
    stopStream();
    onClose();
  }

  function handleClose() {
    if (phase === "recording" || phase === "paused" || phase === "requesting") {
      cancelAndClose();
      return;
    }
    onClose();
  }

  const canRetryTranscription =
    Boolean(audioRef.current) && failureCode !== "too-long" && failureCode !== "unsupported";

  function retry() {
    if (canRetryTranscription && audioRef.current) {
      void runTranscription(audioRef.current);
      return;
    }
    recordAgain();
    void startRecording();
  }

  function insert(mode: "append" | "replace") {
    const value = draft.trim();
    if (!value) return;
    if (mode === "replace" && !replaceArmed) {
      setReplaceArmed(true);
      return;
    }
    audioRef.current = null;
    onInsert(value, mode);
    onClose("composer");
  }

  return (
    <section className="voice" id="voice-note" aria-label="Voice note">
      <div className="voice__head">
        <div>
          <span className="eyebrow">Voice note</span>
          <h3 className="voice__title">Speak the day.</h3>
        </div>
        <button type="button" className="voice__close" onClick={handleClose} aria-label="Close the voice note">
          <Icon name="close" size={16} />
        </button>
      </div>

      {phase === "idle" ? (
        <div className="voice__body">
          <button type="button" className="voice__start" onClick={() => void startRecording()}>
            <span className="voice__record" aria-hidden="true">
              <Icon name="mic" size={26} />
            </span>
            <span className="voice__start-copy">
              <strong>Start recording</strong>
              <span>Up to {MAX_LABEL}. Pause, stop, and edit the words before they land.</span>
            </span>
          </button>
          <p className="voice__privacy">
            <Icon name="shield" size={14} /> Audio goes to Morrow&apos;s server and Cloudflare&apos;s Whisper model
            to become text. It is not stored or logged.
          </p>
          <div className="voice__actions">
            <button type="button" className="voice__cancel" onClick={() => onClose()}>
              Type instead
            </button>
          </div>
        </div>
      ) : null}

      {phase === "requesting" ? (
        <div className="voice__working" role="status">
          <span className="voice__spinner" aria-hidden="true" />
          <div>
            <strong>Opening the microphone.</strong>
            <p>Your browser may ask for permission.</p>
          </div>
        </div>
      ) : null}

      {phase === "recording" || phase === "paused" ? (
        <div className="voice__live">
          <div className="voice__wave">
            <VoiceWave stream={stream} paused={phase === "paused"} />
            <span className="voice__timer" role="timer" aria-label={`Recording time ${formatRecordingTime(elapsed)}`}>
              {formatRecordingTime(elapsed)}
            </span>
          </div>
          <div className="voice__live-row">
            <span className={`voice__pulse${phase === "paused" ? " is-paused" : ""}`} aria-hidden="true" />
            <span role="status">
              {phase === "paused" ? "Paused" : "Recording"} · up to {MAX_LABEL}
            </span>
          </div>
          <div className="voice__actions">
            <button
              className="btn btn--secondary btn--sm"
              type="button"
              onClick={phase === "paused" ? resumeRecording : pauseRecording}
            >
              <Icon name={phase === "paused" ? "play" : "pause"} size={14} />
              {phase === "paused" ? "Resume" : "Pause"}
            </button>
            <button className="btn btn--primary btn--sm" type="button" onClick={stopRecording}>
              <Icon name="stop" size={14} />
              Stop and transcribe
            </button>
            <button className="voice__cancel" type="button" onClick={cancelAndClose}>
              Cancel
            </button>
          </div>
          <p className="voice__privacy">
            <Icon name="shield" size={14} /> The audio is sent once for transcription and is not stored.
          </p>
        </div>
      ) : null}

      {phase === "transcribing" ? (
        <div className="voice__working" role="status">
          <span className="voice__spinner" aria-hidden="true" />
          <div>
            <strong>Turning your voice into text.</strong>
            <p>A long note can take up to a minute. The audio is not kept.</p>
          </div>
        </div>
      ) : null}

      {phase === "review" ? (
        <div className="voice__review">
          <label className="voice__label" htmlFor="voice-draft">
            Your words, before they land.
          </label>
          <textarea
            ref={draftRef}
            id="voice-draft"
            className="voice__draft"
            value={draft}
            rows={5}
            onChange={(event) => {
              setDraft(event.target.value);
              setReplaceArmed(false);
            }}
          />
          <p className="voice__help">Fix anything the transcriber misheard. Nothing is added until you choose.</p>
          {replaceArmed ? (
            <div className="voice__confirm" role="alert">
              <p>Replace what is already on the page with these words?</p>
              <div className="voice__actions">
                <button className="btn btn--clay btn--sm" type="button" onClick={() => insert("replace")}>
                  Replace the page
                </button>
                <button className="btn btn--ghost btn--sm" type="button" onClick={() => setReplaceArmed(false)}>
                  Keep my words
                </button>
              </div>
            </div>
          ) : (
            <div className="voice__actions">
              <button
                className="btn btn--primary btn--sm"
                type="button"
                onClick={() => insert("append")}
                disabled={!draft.trim()}
              >
                Add to the page
              </button>
              {existingText.trim() ? (
                <button className="btn btn--secondary btn--sm" type="button" onClick={() => insert("replace")}>
                  Replace the page
                </button>
              ) : null}
              <button className="btn btn--ghost btn--sm" type="button" onClick={recordAgain}>
                Record again
              </button>
            </div>
          )}
          <p className="voice__privacy">
            <Icon name="shield" size={14} /> The audio is gone. Only these words came back.
          </p>
        </div>
      ) : null}

      {phase === "error" ? (
        <div className="voice__body">
          <div className="voice__error" role="alert">
            <Icon name={errorKind === "permission" ? "mic" : "shield"} size={18} />
            <div>
              <strong>
                {errorKind === "permission"
                  ? "The microphone did not open."
                  : errorKind === "unsupported"
                    ? "Voice notes are not available here."
                    : "That did not come through."}
              </strong>
              <p>{error}</p>
            </div>
          </div>
          <div className="voice__actions">
            {errorKind !== "unsupported" ? (
              <button className="btn btn--primary btn--sm" type="button" onClick={retry}>
                {canRetryTranscription ? "Try transcribing again" : "Try again"}
              </button>
            ) : null}
            {audioRef.current ? (
              <button className="btn btn--secondary btn--sm" type="button" onClick={recordAgain}>
                Record again
              </button>
            ) : null}
            <button className="btn btn--ghost btn--sm" type="button" onClick={() => onClose()}>
              Type instead
            </button>
          </div>
          <p className="voice__privacy">
            <Icon name="shield" size={14} /> Nothing was added to the page.
          </p>
        </div>
      ) : null}

    </section>
  );
}
