import { useMemo, useState } from "react";
import { Shell } from "../components/Shell";
import { Banner, EmptyState, Source } from "../components/common";
import { formatLongDate, formatMonthYear, monthGrid, todayKey } from "../lib/dates";
import { isSampleRoute } from "../lib/route";
import { useMorrow } from "../state/store";

function monthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

export function Calendar() {
  const { data } = useMorrow();
  const today = todayKey();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState(today);
  const sample = isSampleRoute();
  const base = sample ? "#/sample" : "#";
  const cells = useMemo(() => monthGrid(cursor.year, cursor.month), [cursor]);
  const entries = data.entries.filter((e) => e.text.trim());
  const currentMonth = now.getFullYear() * 12 + now.getMonth();
  const shownMonth = cursor.year * 12 + cursor.month;
  const canNext = shownMonth < currentMonth;

  const stats = useMemo(() => {
    const prefix = monthKey(cursor.year, cursor.month);
    let written = 0;
    let safety = 0;
    let gaps = 0;
    for (const entry of entries) {
      if (!entry.date.startsWith(prefix)) continue;
      written += 1;
      if (entry.safetySaved) safety += 1;
    }
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${prefix}-${String(day).padStart(2, "0")}`;
      if (key >= today) break;
      if (!entries.some((e) => e.date === key)) gaps += 1;
    }
    return { written, safety, gaps };
  }, [cursor, entries, today]);

  const entry = entries.find((e) => e.date === selected);
  const observations = data.observations.filter((o) => o.entryId === entry?.id);
  const isToday = selected === today;
  const isFuture = selected > today;

  function shift(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  }

  function choose(key: string, inMonth: boolean) {
    if (!inMonth) {
      const [y, m] = key.split("-").map(Number);
      if (y * 12 + (m - 1) > currentMonth) return;
      setCursor({ year: y, month: m - 1 });
    }
    setSelected(key);
  }

  return (
    <Shell
      active="calendar"
      crumbs="Calendar"
      actions={
        <a className="link link--quiet" href={`${base}/today`}>
          Back to today
        </a>
      }
    >
      <div className="page page--wide">
        <div className="page-header">
          <div className="page-header__row">
            <div>
              <span className="eyebrow">The days you wrote</span>
              <h1 className="page-title" style={{ marginTop: 12 }}>
                {formatMonthYear(cursor.year, cursor.month)}.
              </h1>
              <p className="lede" style={{ marginTop: 14 }}>
                {stats.written} day{stats.written === 1 ? "" : "s"} written
                {stats.safety ? ` · ${stats.safety} saved without analysis` : ""} · {stats.gaps} gap
                {stats.gaps === 1 ? "" : "s"}. A gap is silence, not failure.
              </p>
            </div>
            <div className="page-header__aside">
              <span className="mono faint">Today is {formatLongDate(today)}</span>
            </div>
          </div>
        </div>

        <div className="calendar-layout">
          <section aria-label={`${formatMonthYear(cursor.year, cursor.month)} calendar`}>
            <div className="cal-toolbar">
              <span className="mono faint">Choose any past or present day</span>
              <div className="cal-nav">
                <button className="btn btn--secondary" type="button" aria-label="Previous month" onClick={() => shift(-1)}>
                  ←
                </button>
                <button
                  className="btn btn--secondary"
                  type="button"
                  aria-label="Next month"
                  onClick={() => shift(1)}
                  disabled={!canNext}
                >
                  →
                </button>
              </div>
            </div>

            <div className="cal-weekdays" aria-hidden="true">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>
            <div className="cal-grid">
              {cells.map((cell) => {
                const cellEntry = entries.find((e) => e.date === cell.key);
                const safety = Boolean(cellEntry?.safetySaved);
                const written = Boolean(cellEntry && !cellEntry.safetySaved);
                const gap = cell.inMonth && cell.key < today && !cellEntry;
                const classes = ["cal-cell"];
                if (!cell.inMonth) classes.push("cal-cell--outside");
                if (written) classes.push("cal-cell--written");
                if (gap) classes.push("cal-cell--gap");
                if (safety) classes.push("cal-cell--safety");
                if (cell.key === today) classes.push("cal-cell--today");
                if (cell.key === selected) classes.push("cal-cell--selected");
                const label = safety ? "Safety-saved" : written ? "Written" : gap ? "Gap" : "";
                return (
                  <button
                    className={classes.join(" ")}
                    type="button"
                    key={cell.key}
                    onClick={() => choose(cell.key, cell.inMonth)}
                    aria-pressed={cell.key === selected}
                  >
                    <span className="cal-cell__num">{cell.day}</span>{" "}
                    <span className="cal-cell__label">{label}</span>
                    <span className="sr-only">, {formatLongDate(cell.key)}</span>
                    {written || gap || safety ? <span className="cal-cell__mark" /> : null}
                  </button>
                );
              })}
            </div>
            <div className="cal-legend">
              <span>
                <i className="legend-mark" /> Written
              </span>
              <span>
                <i className="legend-mark legend-mark--gap" /> Gap · silence
              </span>
              <span>
                <i className="legend-mark legend-mark--safety" /> Safety-saved
              </span>
            </div>
          </section>

          <aside className="cal-detail" aria-label="Selected day">
            <span className="cal-detail__date">{formatLongDate(selected)}</span>
            {entry ? (
              <>
                <h2 className="cal-detail__title">
                  {entry.safetySaved
                    ? "Saved without analysis."
                    : observations.length
                      ? "A day with sources."
                      : "A closed day without a reading."}
                </h2>
                {entry.safetySaved ? (
                  <Banner tone="clay" title="Safety came first.">
                    The writing is here. No habits were read from this day, so it doesn’t count toward your patterns.
                  </Banner>
                ) : null}
                <div className="journal__sheet past-entry__sheet">
                  <div className="journal__prompt">
                    {entry.savedAt ? "Saved reading" : entry.sealedAt ? "Closed without a reading" : "Open page"}
                  </div>
                  <p className="cal-detail__text">{entry.text}</p>
                </div>
                {observations.length ? (
                  <>
                    <div className="source-list">
                      {observations.map((obs) => (
                        <Source key={obs.id} obs={obs} />
                      ))}
                    </div>
                    <div className="cluster">
                      <a className="btn btn--secondary" href={`${base}/today/${entry.date}`}>
                        Open the full day
                      </a>
                      {entry.sealedAt ? (
                        <a className="btn btn--ghost" href={`${base}/receipt/${entry.date}`}>
                          Open the receipt
                        </a>
                      ) : null}
                    </div>
                  </>
                ) : entry.safetySaved ? null : (
                  <p className="cal-detail__empty">
                    No habits were read for this day. The writing is still a written day.
                  </p>
                )}
              </>
            ) : isFuture ? (
              <>
                <h2 className="cal-detail__title">This day has not happened yet.</h2>
                <p className="cal-detail__empty">The calendar only describes days you can still write. Today is the open page.</p>
                <a className="btn btn--secondary" href={`${base}/today`}>
                  Go to today
                </a>
              </>
            ) : isToday ? (
              <>
                <h2 className="cal-detail__title">Today is still open.</h2>
                <p className="cal-detail__empty">A few honest lines are enough. Nothing here asks for a full account of the day.</p>
                <a className="btn btn--primary" href={`${base}/today`}>
                  Write today
                </a>
              </>
            ) : (
              <>
                <h2 className="cal-detail__title">No entry.</h2>
                <p className="cal-detail__empty">
                  A gap is not failure. It is a day you did not write down. The arithmetic does not count it as a zero; it
                  stays silence.
                </p>
                <EmptyState title="Today is the page you can write.">
                  <a className="btn btn--primary" href={`${base}/today`}>
                    Write today instead
                  </a>
                </EmptyState>
              </>
            )}
            <div className="source" style={{ marginTop: 6 }}>
              <p className="source__quote">&ldquo;A missing day is silence, not a zero.&rdquo;</p>
              <p className="source__meta">How Morrow counts · not a personal number</p>
            </div>
          </aside>
        </div>
      </div>
    </Shell>
  );
}
