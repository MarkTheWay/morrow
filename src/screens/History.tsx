import { JournalQuestions } from "../components/Reflections";
import { useMemo } from "react";
import { Shell } from "../components/Shell";
import { DayStrip, Source } from "../components/common";
import { formatShortDate } from "../lib/dates";
import { getEvidence, readingDates, type HabitEvidence } from "../lib/frequency";
import { isSampleRoute } from "../lib/route";
import { useMorrow } from "../state/store";
import { useToday } from "../lib/useToday";

function ThreadMarks({
  habit,
  window,
  readDates,
  today,
}: {
  habit: HabitEvidence;
  window: string[];
  readDates: Set<string>;
  today: string;
}) {
  return (
    <span className="thread__marks" aria-hidden="true">
      {window.map((date) => {
        const seen = habit.observations.some((obs) => obs.date === date);
        const read = readDates.has(date);
        const state = seen ? "is-seen" : read ? "is-read" : "is-silent";
        return (
          <i
            key={date}
            className={`thread__mark ${state}${date === today ? " is-today" : ""}`}
            title={`${formatShortDate(date)} · ${seen ? "appeared" : read ? "no mention" : "no reading"}`}
          />
        );
      })}
    </span>
  );
}

function recordLine(habit: HabitEvidence): string {
  if (habit.confidence === "Strong") return "The pattern holds across three reading weeks.";
  if (habit.confidence === "Steady") return "The pattern repeats across two reading weeks.";
  return "The record is still thin.";
}

function Thread({
  habit,
  window,
  readDates,
  today,
}: {
  habit: HabitEvidence;
  window: string[];
  readDates: Set<string>;
  today: string;
}) {
  const mostRecent = habit.observations[0]?.date;
  return (
    <details className="thread" data-polarity={habit.polarity}>
      <summary className="thread__summary">
        <span className="thread__name">{habit.label}</span>
        <span className="thread__meta">
          Named on {habit.happenedDays} of {habit.observedDays} reading day
          {habit.observedDays === 1 ? "" : "s"}
          {mostRecent ? ` · most recent ${formatShortDate(mostRecent)}` : ""}
        </span>
        <span className="thread__toggle" aria-hidden="true" />
        <ThreadMarks habit={habit} window={window} readDates={readDates} today={today} />
      </summary>
      <div className="thread__body">
        <p className="thread__sources-lede">Every sentence that named this habit.</p>
        <p className="thread__record">{recordLine(habit)}</p>
        <div className="source-list">
          {habit.observations.map((obs) => (
            <Source key={obs.id} obs={obs} />
          ))}
        </div>
      </div>
    </details>
  );
}

function storyLead(evidence: ReturnType<typeof getEvidence>): string {
  if (evidence.readingDays === 0) {
    return "No reading day in the last three weeks. History waits for a saved reading.";
  }
  if (!evidence.habits.length) {
    return `You saved a reading on ${evidence.readingDays} of the last 21 days. The readings named no habit.`;
  }
  const top = [...evidence.habits].sort((a, b) => b.happenedDays - a.happenedDays)[0];
  const good = evidence.habits.filter((habit) => habit.polarity === "good").length;
  const bad = evidence.habits.length - good;
  const named =
    top.happenedDays === evidence.readingDays && evidence.readingDays === 1
      ? "the only reading day"
      : `${top.happenedDays} of ${evidence.readingDays} reading days`;
  const pair =
    good && bad
      ? `${good} good and ${bad} bad`
      : good
        ? `${good} good`
        : `${bad} bad`;
  return `You saved a reading on ${evidence.readingDays} of the last 21 days. ${top.label} comes back most: the readings named it on ${named}. ${pair} habit${evidence.habits.length === 1 ? " appears" : "s appear"} in these pages.`;
}

function HistoryBody({
  evidence,
  readDates,
  base,
  sample,
  today,
}: {
  evidence: ReturnType<typeof getEvidence>;
  readDates: Set<string>;
  base: string;
  sample: boolean;
  today: string;
}) {
  const good = evidence.habits.filter((habit) => habit.polarity === "good");
  const bad = evidence.habits.filter((habit) => habit.polarity === "bad");
  return (
    <>
      <section className="history-story" aria-labelledby="history-story-title">
        <span className="eyebrow" id="history-story-title">
          What the pages hold
        </span>
        <p className="history-story__lead">{storyLead(evidence)}</p>
        <p className="history-story__fine">
          A count uses the days with a saved reading. A day without a reading is silence, not a zero.
        </p>
      </section>

      <section className="history-days" aria-labelledby="history-days-title">
        <div className="history-days__head">
          <span className="eyebrow" id="history-days-title">
            The last 21 days
          </span>
          <span className="mono faint">
            {evidence.writtenDays} written day{evidence.writtenDays === 1 ? "" : "s"} · {evidence.readingDays} reading
            day{evidence.readingDays === 1 ? "" : "s"}
          </span>
        </div>
        <DayStrip ticks={evidence.ticks} />
        <div className="history-days__dates mono faint" aria-hidden="true">
          <span>{formatShortDate(evidence.window[0] ?? today)}</span>
          <span>today</span>
        </div>
      </section>

      {evidence.habits.length ? (
        <div className="thread-groups">
          {[
            {
              title: "Good",
              copy: "What the days carried.",
              items: good,
              tone: "good" as const,
            },
            {
              title: "Bad",
              copy: "What took from the days.",
              items: bad,
              tone: "bad" as const,
            },
          ].map((group) => (
            <section
              className={`thread-group thread-group--${group.tone}`}
              key={group.title}
              aria-labelledby={`thread-${group.tone}`}
            >
              <div className="thread-group__head">
                <h2 className="thread-group__title" id={`thread-${group.tone}`}>
                  {group.title}
                </h2>
                <p className="thread-group__copy">{group.copy}</p>
                <span className="thread-group__count mono faint">
                  {group.items.length} habit{group.items.length === 1 ? "" : "s"}
                </span>
              </div>
              {group.items.length ? (
                group.items.map((habit) => (
                  <Thread
                    key={habit.habit}
                    habit={habit}
                    window={evidence.window}
                    readDates={readDates}
                    today={today}
                  />
                ))
              ) : (
                <p className="thread-group__empty">No habit in this list for these three weeks.</p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <div className="history-empty">
          <h2>No habits in these three weeks.</h2>
          <p>
            A day you wrote but did not mention a habit is silence, not a zero. History fills from days with a saved
            reading.
          </p>
          <div className="cluster">
            <a className="btn btn--secondary" href={`${base}/today`}>
              Write today
            </a>
            {!sample ? (
              <a className="btn btn--ghost" href="#/sample/history">
                Look at sample days
              </a>
            ) : null}
          </div>
        </div>
      )}

      <div className="history-foot">
        <p className="history-foot__note">
          A line counts the days a habit appeared, out of the days Morrow could read. This is a description, never a
          score.
        </p>
        <a className="btn btn--primary" href={`${base}/patterns`}>
          View patterns
        </a>
      </div>
    </>
  );
}

export function History() {
  const { data } = useMorrow();
  const today = useToday();
  const sample = isSampleRoute();
  const base = sample ? "#/sample" : "#";
  const evidence = useMemo(() => getEvidence(data, today), [data, today]);
  const readDates = useMemo(() => readingDates(data), [data]);

  return (
    <Shell
      active="history"
      crumbs="History"
      actions={
        <span className="cluster">
          <a className="link link--quiet" href={`${base}/calendar`}>
            Read the days
          </a>
          <a className="link link--quiet" href={`${base}/today`}>
            Write today
          </a>
        </span>
      }
    >
      <div className="page history-page">
        <header className="history-head">
          <span className="eyebrow">The last three weeks</span>
          <h1 className="page-title">History.</h1>
          <p className="lede">
            The habits your words carried, and the days each one came back. Open a line to read the sentences behind
            it.
          </p>
        </header>

        <JournalQuestions />
        <HistoryBody
          evidence={evidence}
          readDates={readDates}
          base={base}
          sample={sample}
          today={today}
        />
      </div>
    </Shell>
  );
}
