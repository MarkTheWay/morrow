import { useEffect, useState } from "react";

import { MorrowLogo } from "./MorrowLogo";

/**
 * The first paint of Morrow, in the same spirit as VANA's preloader:
 * a black field, a small wordmark, then a slide away.
 * It is deliberately short; the app is local and usually ready at once.
 */
export function Preloader() {
  const [phase, setPhase] = useState<"loading" | "hiding" | "done">("loading");

  useEffect(() => {
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const started = performance.now();
    // Allow the signature and its dot to settle before the cover exits.
    const minimum = reduce ? 250 : 1450;
    let frame = 0;
    let finished = false;
    let fallback = 0;
    let exitTimer = 0;

    body.style.overflow = "hidden";
    body.dataset.morrowReady = "false";
    body.setAttribute("aria-busy", "true");

    function finish() {
      if (finished) return;
      finished = true;
      setPhase("hiding");
      window.clearTimeout(fallback);
      exitTimer = window.setTimeout(
        () => {
          body.style.overflow = previousOverflow;
          body.dataset.morrowReady = "true";
          body.removeAttribute("aria-busy");
          setPhase("done");
        },
        reduce ? 220 : 500,
      );
    }

    function tick() {
      const elapsed = performance.now() - started;
      const loaded = document.readyState === "complete";
      if (loaded && elapsed >= minimum) {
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
      window.clearTimeout(exitTimer);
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
        <MorrowLogo />
      </div>
    </div>
  );
}
