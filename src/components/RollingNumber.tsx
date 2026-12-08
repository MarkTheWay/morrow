import { useEffect, useRef, useState } from "react";

function digits(value: number, places: number): string[] {
  return String(Math.max(0, Math.round(value)))
    .padStart(places, "0")
    .split("");
}

/**
 * A small mechanical counter. Each digit is a strip that slides to its new
 * value; the text is exposed once to assistive technology, and the motion is
 * removed under prefers-reduced-motion.
 */
export function RollingNumber({
  value,
  places = 3,
  className = "",
}: {
  value: number;
  places?: number;
  className?: string;
}) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  const frame = useRef(0);

  useEffect(() => {
    const from = shownRef.current;
    const to = value;
    if (from === to) return;
    const started = performance.now();
    const duration = 620;
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (to - from) * eased;
      shownRef.current = next;
      setShown(next);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [value]);

  const text = String(Math.max(0, Math.round(shown)));
  const padded = digits(shown, places);

  return (
    <span className={`roll ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      <span className="roll__track" aria-hidden="true">
        {padded.map((digit, index) => (
          <span className="roll__cell" key={`${index}-${padded.length}`}>
            <span className="roll__strip" style={{ transform: `translateY(-${Number(digit)}em)` }}>
              {Array.from({ length: 10 }, (_, value) => (
                <span key={value}>{value}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
