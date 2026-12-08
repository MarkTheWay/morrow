import { Shell } from "../components/Shell";
import { formatLongDate } from "../lib/dates";
import { promptFor } from "../lib/prompts";
import { isSampleRoute } from "../lib/route";
import { useMorrow } from "../state/store";
import type { Entry, Observation, ReaderSource } from "../lib/types";

function words(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function sealedTime(entry: Entry): string {
  if (!entry.sealedAt) return "";
  return new Date(entry.sealedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function readerLine(observations: Observation[]): string {
  const sources = new Set(observations.map((obs) => obs.source));
  if (sources.size === 0) return "No habits were read from this day.";
  if (sources.size > 1) return "Read on this device and by the AI reader.";
  const only = [...sources][0] as ReaderSource;
  return only === "ai" ? "Read by the AI reader." : only === "manual" ? "Habits added by you." : "Read on this device.";
}

export function Receipt({ date }: { date: string }) {
  const { data } = useMorrow();
  const sample = isSampleRoute();
  const base = sample ? "#/sample" : "#";
  const entry = data.entries.find((item) => item.date === date);
  const observations = data.observations.filter((obs) => obs.entryId === entry?.id);

  if (!entry || !entry.sealedAt) {
    return (
      <Shell
        active="today"
        crumbs={`Today · ${formatLongDate(date)}`}
        actions={
          <a className="link link--quiet" href={`${base}/today`}>
            Today&apos;s page
          </a>
        }
      >
        <div className="page">
          <span className="eyebrow">{formatLongDate(date)}</span>
          <h1 className="page-title">No receipt yet.</h1>
          <p className="lede">
            A receipt is written when a day closes. {entry ? "This page is still open; the reading can be saved until midnight." : "There is no page here."}
          </p>
          <div className="cluster">
            <a className="btn btn--primary" href={`${base}/today`}>
              {entry ? "Open today's page" : "Write today"}
            </a>
            <a className="btn btn--secondary" href={`${base}/history`}>
              History
            </a>
          </div>
        </div>
      </Shell>
    );
  }

  const good = observations.filter((obs) => obs.polarity === "good");
  const bad = observations.filter((obs) => obs.polarity === "bad");

  return (
    <Shell
      active="today"
      crumbs={`Today · ${formatLongDate(date)} · Receipt`}
    >
      <div className="page receipt-page">
        <header className="receipt-head">
          <span className="eyebrow">{formatLongDate(date)} · closed</span>
          <h1 className="page-title">The day, in return.</h1>
          <p className="lede">
            A record of what was written and what the reading found. This is a description of one day, not a verdict.
          </p>
        </header>

        <article className="receipt" aria-label={`Receipt for ${formatLongDate(date)}`}>
          <div className="receipt__tear" aria-hidden="true" />
          <header className="receipt__brand">
            <span>Morrow</span>
            <span>No. {date.replaceAll("-", "")}</span>
          </header>

          <dl className="receipt__meta">
            <div className="receipt__line">
              <dt>Day</dt>
              <dd>{formatLongDate(date)}</dd>
            </div>
            <div className="receipt__line">
              <dt>Prompt</dt>
              <dd>{promptFor(date)}</dd>
            </div>
            <div className="receipt__line">
              <dt>Words</dt>
              <dd>{words(entry.text)}</dd>
            </div>
            <div className="receipt__line">
              <dt>Closed</dt>
              <dd>
                {sealedTime(entry)} ·{" "}
                {entry.safetySaved ? "saved without analysis" : entry.sealedBy === "midnight" ? "midnight" : "by you"}
              </dd>
            </div>
            <div className="receipt__line">
              <dt>Reading</dt>
              <dd>{readerLine(observations)}</dd>
            </div>
          </dl>

          <div className="receipt__rule" aria-hidden="true" />

          {observations.length ? (
            <div className="receipt__habits">
              {[
                { label: "Good", items: good, tone: "good" as const },
                { label: "Bad", items: bad, tone: "bad" as const },
              ].map((lane) => (
                <section className={`receipt__lane receipt__lane--${lane.tone}`} key={lane.label} aria-label={lane.label}>
                  <h2 className="receipt__lane-label">{lane.label}</h2>
                  {lane.items.length ? (
                    lane.items.map((obs) => (
                      <div className="receipt__habit" key={obs.id}>
                        <strong>{obs.label}</strong>
                        <p>&ldquo;{obs.quote}&rdquo;</p>
                      </div>
                    ))
                  ) : (
                    <p className="receipt__empty">Nothing in this lane.</p>
                  )}
                </section>
              ))}
            </div>
          ) : (
            <p className="receipt__empty receipt__empty--wide">
              No habits were read from this day. The writing is still a written day, and silence is not a zero.
            </p>
          )}

          <div className="receipt__rule" aria-hidden="true" />

          <p className="receipt__note">
            Two lanes, one day. A habit is an occurrence in your own words, counted against the days Morrow could read.
            Nothing here predicts a lifespan, a diagnosis or an outcome.
          </p>
          <footer className="receipt__foot">
            <span>Stored in this browser</span>
            <span>Screen only · export arrives later</span>
          </footer>
          <div className="receipt__tear receipt__tear--bottom" aria-hidden="true" />
        </article>

        <div className="cluster receipt-actions">
          <a className="btn btn--primary" href={`${base}/today`}>
            Back to today
          </a>
          <a className="btn btn--secondary" href={`${base}/history`}>
            Open history
          </a>
        </div>
      </div>
    </Shell>
  );
}
