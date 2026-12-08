import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const DOTS = 100;
const STEP = 2;

function Ticks({ marks, tone }: { marks: boolean[]; tone: "now" | "changed" }) {
  return (
    <div className={`fork-field__ticks fork-field__ticks--${tone}`}>
      {marks.map((on, index) => (
        <span key={index} className={`fork-tick${on ? " is-on" : ""}`} />
      ))}
    </div>
  );
}

/** Compare two percentages on a grid of 100 dots. */
export function ForkField({
  observed,
  target,
  habitLabel,
}: {
  observed: number;
  target: number;
  habitLabel: string;
}) {
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const field = useRef<HTMLDivElement>(null);

  const marks = (rate: number) => Array.from({ length: DOTS }, (_, i) =>
    Math.floor(((i + 1) * Math.round(rate * DOTS)) / DOTS) > Math.floor((i * Math.round(rate * DOTS)) / DOTS),
  );
  const current = marks(observed);
  const changed = marks(target / 7);

  function move(clientX: number) {
    const node = field.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, next)));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    move(event.clientX);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    move(event.clientX);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const keys: Record<string, number> = {
      ArrowLeft: -STEP,
      ArrowDown: -STEP,
      ArrowRight: STEP,
      ArrowUp: STEP,
    };
    if (event.key === "Home") {
      event.preventDefault();
      setPosition(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setPosition(100);
      return;
    }
    const delta = keys[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    setPosition((value) => Math.max(0, Math.min(100, value + delta)));
  }

  return (
    <div
      className={`fork-field${dragging ? " is-dragging" : ""}`}
      ref={field}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="fork-field__layer" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }} aria-hidden="true">
        <Ticks marks={current} tone="now" />
      </div>
      <div className="fork-field__layer" style={{ clipPath: `inset(0 0 0 ${position}%)` }} aria-hidden="true">
        <Ticks marks={changed} tone="changed" />
      </div>
      <div className="fork-field__seam" style={{ left: `${position}%` }} aria-hidden="true" />
      <button
        type="button"
        className="fork-field__handle"
        style={{ left: `${position}%` }}
        role="slider"
        aria-label={`Compare recorded and target rates for ${habitLabel}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${Math.round(position)} percent of the chart showing the recorded rate`}
        onKeyDown={onKeyDown}
      >
        <span className="fork-field__grip" aria-hidden="true">
          <span />
          <span />
        </span>
      </button>
      <p className="sr-only">
        The left shows the recorded rate for {habitLabel}. The right shows your target. Use the arrow keys to move the divider.
      </p>
    </div>
  );
}
