import type { ReactNode } from "react";
import type { HabitEvidence, DayTick } from "../lib/frequency";
import type { Observation } from "../lib/types";
import { formatShortDate } from "../lib/dates";

export function Banner({
  tone = "quiet",
  title,
  children,
  actions,
}: {
  tone?: "quiet" | "clay" | "moss";
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className={`banner${tone === "clay" ? " banner--clay" : tone === "moss" ? " banner--moss" : " banner--quiet"}`}>
      <div className="banner__content">
        <span className="banner__title">{title}</span>
        {children ? <span className="banner__body">{children}</span> : null}
        {actions ? <div className="banner__actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      {children ? <p>{children}</p> : null}
      {actions ? <div className="cluster">{actions}</div> : null}
    </div>
  );
}

export function Confidence({ value }: { value: string }) {
  const cls = value === "Strong" ? "strong" : value === "Steady" ? "steady" : "early";
  return (
    <span className={`confidence confidence--${cls}`}>
      <span className="confidence__dot" />
      {value}
    </span>
  );
}

/** The last 21 days at a glance. A day with no reading is silence, not zero. */
export function DayStrip({ ticks }: { ticks: DayTick[] }) {
  const written = ticks.filter((t) => t.written).length;
  const readings = ticks.filter((t) => t.reading).length;
  const safety = ticks.filter((t) => t.safety).length;
  return (
    <div>
      <div
        className="day-strip"
        role="img"
        aria-label={`${written} written days and ${readings} saved readings in the last 21 days${safety ? `, ${safety} saved without analysis` : ""}. Empty ticks are silence, not zero.`}
      >
        {ticks.map((tick) => (
          <span
            key={tick.date}
            className={`day-tick${tick.reading ? " day-tick--observed" : tick.written ? " day-tick--written" : ""}${tick.safety ? " day-tick--safety" : ""}${tick.today ? " day-tick--today" : ""}`}
            title={`${formatShortDate(tick.date)}${tick.reading ? " · saved reading" : tick.written ? " · written" : " · silence"}${tick.safety ? " · saved without analysis" : ""}`}
          />
        ))}
      </div>
      <div className="day-strip__legend">
        <span>
          <i className="legend-mark" /> saved reading
        </span>
        <span>
          <i className="legend-mark legend-mark--gap" /> written, unread
        </span>
        <span>
          <i className="legend-mark legend-mark--safety" /> safety-saved
        </span>
      </div>
    </div>
  );
}

/** One sentence behind a habit line. Text only, never HTML. */
export function Source({ obs }: { obs: Observation }) {
  return (
    <div className="source">
      <p className="source__quote">&ldquo;{obs.quote}&rdquo;</p>
      <p className="source__meta">
        {formatShortDate(obs.date)} · {obs.polarity === "good" ? "Good" : "Bad"} ·{" "}
        {obs.source === "ai" ? "AI reader" : obs.source === "manual" ? "added by you" : "on-device fallback"}
      </p>
    </div>
  );
}

export type { HabitEvidence };
