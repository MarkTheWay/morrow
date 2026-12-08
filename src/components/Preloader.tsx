import { useEffect, useRef, useState } from "react";

/**
 * The first paint of Morrow, in the same spirit as VANA's preloader:
 * a black field, a small wordmark, a quiet counter, then a blurred slide away.
 * It is deliberately short; the app is local and usually ready at once.
 */
export function Preloader() {
  const [phase, setPhase] = useState<"loading" | "hiding" | "done">("loading");
  const percentRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const started = performance.now();
    const minimum = 620;
    let frame = 0;
    let finished = false;
    let fallback = 0;

    body.style.overflow = "hidden";
    body.dataset.morrowReady = "false";
    body.setAttribute("aria-busy", "true");

    function finish() {
      if (finished) return;
      finished = true;
      if (percentRef.current) percentRef.current.textContent = "100%";
      setPhase("hiding");
      window.clearTimeout(fallback);
      window.setTimeout(
        () => {
          body.style.overflow = previousOverflow;
          body.dataset.morrowReady = "true";
          body.removeAttribute("aria-busy");
          setPhase("done");
        },
        reduce ? 220 : 1280,
      );
    }

    function tick() {
      const elapsed = performance.now() - started;
      const loaded = document.readyState === "complete";
      const progress = loaded && elapsed >= minimum ? 1 : Math.min(0.94, elapsed / (minimum * 1.35));
      if (percentRef.current) percentRef.current.textContent = `${Math.round(progress * 100)}%`;
      if (progress >= 1) {
        finish();
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    // A slow font or a blocked image never leaves the cover on screen.
    fallback = window.setTimeout(finish, 4200);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
      body.style.overflow = previousOverflow;
      body.dataset.morrowReady = "true";
      body.removeAttribute("aria-busy");
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`preloader${phase === "hiding" ? " preloader--hiding" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Morrow"
    >
      <div className="preloader__inner">
        <span className="preloader__logo">Morrow</span>
        <span className="preloader__mark" aria-hidden="true" />
        <span className="preloader__percent" ref={percentRef} aria-hidden="true">
          0%
        </span>
      </div>
    </div>
  );
}
