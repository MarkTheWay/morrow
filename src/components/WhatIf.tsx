import { useMemo, useState } from "react";
import { Banner, Confidence, Source } from "./common";
import { ForkField } from "./ForkField";
import { RollingNumber } from "./RollingNumber";
import { addDays } from "../lib/dates";
import { getEntitlement } from "../lib/entitlement";
import { getEvidence, perWeek, readingDates, type HabitEvidence } from "../lib/frequency";
import { forkValue, tradeValidTarget } from "../lib/trade";
import { computeTestOutcome, testProgress } from "../lib/test";
import { ageFromBirthYear } from "../lib/projection";
import { addTest, updateTest, useMorrow } from "../state/store";
import { daysWoven, useToday } from "../lib/useToday";
import type { Observation, TradeTest } from "../lib/types";

const GATE_DAYS = 7;

function defaultTarget(habit: HabitEvidence): number {
  const base = Math.round(perWeek(habit.rate) * 2) / 2;
  const next = habit.polarity === "good" ? base + 1 : base - 1;
  return Math.max(0, Math.min(GATE_DAYS, next));
}

function TestList({
  tests,
  observations,
  readingDates,
  today,
}: {
  tests: TradeTest[];
  observations: Observation[];
  readingDates: Set<string>;
  today: string;
}) {
  if (!tests.length) return null;
  return (
    <section className="now-block" aria-labelledby="tests-head">
      <div className="now-head">
        <div>
          <span className="eyebrow">Seven-day tests</span>
          <h2 className="section-title" id="tests-head" style={{ marginTop: 8 }}>
            What the trial days show.
          </h2>
        </div>
      </div>
      {tests
        .slice()
        .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))
        .map((test) => {
          const progress = testProgress(test, today);
          const outcome =
            test.status === "active" || test.status === "stopped" || test.status === "kept"
              ? computeTestOutcome(test, observations, readingDates, today)
              : null;
          return (
            <div className="aside-card" key={test.id}>
              <span className="aside-card__title">
                {test.label} · {test.direction === "more" ? "more" : "less"} · {test.target.toFixed(1)} / week
              </span>
              <p className="aside-card__body">
                {test.startDate} to {test.endDate}. {progress.dayLabel}.{" "}
                {test.status === "stopped"
                  ? "Stopped by you."
                  : test.status === "kept"
                    ? "Kept."
                    : test.status === "released"
                      ? "Let go."
                      : ""}
              </p>
              {outcome ? (
                <>
                  <div className="test-result">
                    <div>
                      <span className="mono faint">Observed</span>
                      <strong>
                        {outcome.happenedDays} of {outcome.observedDays} days
                      </strong>
                    </div>
                    <div>
                      <span className="mono faint">Baseline</span>
                      <strong>{perWeek(outcome.baselineRate).toFixed(1)} / wk</strong>
                    </div>
                    <div>
                      <span className="mono faint">Range</span>
                      <strong>
                        {Math.round(outcome.low * 100)}–{Math.round(outcome.high * 100)}%
                      </strong>
                    </div>
                  </div>
                  <p className="aside-card__body">{outcome.summary}</p>
                  {!outcome.enoughEvidence ? (
                    <p className="mono faint">Not enough evidence for a result. Silence is not a zero.</p>
                  ) : null}
                  {test.status === "active" ? (
                    <div className="cluster">
                      <button
                        className="btn btn--secondary btn--sm"
                        type="button"
                        onClick={() => updateTest(test.id, { status: "kept" })}
                      >
                        Keep this test
                      </button>
                      <button
                        className="btn btn--ghost btn--sm"
                        type="button"
                        onClick={() => updateTest(test.id, { status: "released" })}
                      >
                        Let it go
                      </button>
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  <div className="test-progress" aria-hidden="true">
                    <span style={{ width: `${(progress.elapsedDays / 7) * 100}%` }} />
                  </div>
                  <p className="mono faint">
                    {progress.remainingDays} day{progress.remainingDays === 1 ? "" : "s"} left.
                  </p>
                  {test.status === "active" ? (
                    <div className="cluster">
                      <button
                        className="btn btn--secondary btn--sm"
                        type="button"
                        onClick={() => updateTest(test.id, { status: "stopped" })}
                      >
                        Stop this test
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          );
        })}
    </section>
  );
}

/**
 * The optional "what if": one habit, two rates, the same year. It is kept
 * behind the seven-day and plan gates, and it is arithmetic, not prophecy.
 */
export function WhatIf({ base, sample }: { base: string; sample: boolean }) {
  const { data } = useMorrow();
  const today = useToday();
  const evidence = useMemo(() => getEvidence(data, today), [data, today]);
  const readDates = useMemo(() => readingDates(data), [data]);
  const access = getEntitlement(data);
  const woven = Math.min(GATE_DAYS, daysWoven(data.profile.onboardingCompletedAt, today));
  const gateOpen = sample || woven >= GATE_DAYS;
  const paidOpen = sample || access.canFuture;
  const eligible = evidence.habits.filter((habit) => habit.enoughEvidence);
  const age = data.profile.birthYear === null ? null : ageFromBirthYear(data.profile.birthYear);
  const pastFutureBoundary = !sample && age !== null && age >= 60;

  const [selectedHabit, setSelectedHabit] = useState("");
  const [targets, setTargets] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const habit = eligible.find((item) => item.habit === selectedHabit) ?? eligible[0];
  const target = habit ? (targets[habit.habit] ?? defaultTarget(habit)) : 0;
  const fork = habit ? forkValue(habit, target, 365) : null;
  const activeTest = data.tests.find((test) => test.status === "active") ?? null;

  function chooseHabit(key: string) {
    setSelectedHabit(key);
    setNotice("");
    setError("");
  }

  function startTest() {
    setError("");
    setNotice("");
    if (sample) {
      setError("Sample days are for looking, not for starting a real test. Start a journal to test a change.");
      return;
    }
    if (!habit || !access.canTest || !tradeValidTarget(target)) {
      setError("A test needs a habit with enough evidence, a whole or half weekly target, and an open plan.");
      return;
    }
    const startDate = today;
    const test: TradeTest = {
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `test-${Date.now()}`,
      habit: habit.habit,
      label: habit.label,
      direction: target >= perWeek(habit.rate) ? "more" : "less",
      baselineRate: habit.rate,
      target,
      startDate,
      endDate: addDays(startDate, 7),
      createdAt: new Date().toISOString(),
      status: "active",
      result: null,
    };
    addTest(test);
    setNotice(
      activeTest
        ? "The old test was marked stopped. This one starts today and reports after seven local days."
        : "The test starts today and reports after seven local days. It will not change the arithmetic.",
    );
  }

  if (!gateOpen) {
    return (
      <div className="not-enough">
        <span className="eyebrow">What if · not yet</span>
        <h2 className="section-title">Seven days first.</h2>
        <p className="lede">
          The what-if appears after seven calendar days, so the arithmetic has something honest to stand on. You have
          woven {woven} of {GATE_DAYS}. A blank day does not reset the count.
        </p>
        <div className="cluster">
          <a className="btn btn--primary" href={`${base}/today`}>
            Write today
          </a>
          <a className="btn btn--secondary" href={`${base}/history`}>
            Open history
          </a>
        </div>
      </div>
    );
  }

  if (pastFutureBoundary) {
    return (
      <div className="not-enough">
        <span className="eyebrow">What if · a product boundary</span>
        <h2 className="section-title">A boundary, not a forecast.</h2>
        <p className="lede">
          The what-if stops at sixty. That is a product boundary, not a statement about your health or how long you
          will live. The writing, the history and the calendar stay open.
        </p>
        <div className="cluster">
          <a className="btn btn--primary" href={`${base}/history`}>
            Open history
          </a>
          <a className="btn btn--secondary" href={`${base}/today`}>
            Write today
          </a>
        </div>
      </div>
    );
  }

  if (!paidOpen) {
    return (
      <div className="now-block">
        <Banner
          tone="quiet"
          title="The what-if is part of the paid journal."
          actions={
            <a className="btn btn--primary btn--sm" href={`${base}/plans`}>
              See plans
            </a>
          }
        >
          Writing, the reading, the seven domains, history and export stay free. {access.label}.
        </Banner>
      </div>
    );
  }

  if (eligible.length === 0 || !habit || !fork) {
    return (
      <div className="not-enough">
        <span className="eyebrow">What if · not yet</span>
        <h2 className="section-title">Not enough evidence yet.</h2>
        <p className="lede">
          You have {evidence.readingDays} day{evidence.readingDays === 1 ? "" : "s"} with a reading. A what-if needs at
          least five reading days, two weeks, and one habit seen twice. That is a floor, not a judgment.
        </p>
        <div className="cluster">
          <a className="btn btn--primary" href={`${base}/today`}>
            Write today
          </a>
          <a className="btn btn--secondary" href={`${base}/history`}>
            Open history
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="fork-page">
      {notice ? (
        <Banner tone="moss" title="Saved.">
          {notice}
        </Banner>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="fork-intro">
        <div>
          <span className="eyebrow">Two futures · one habit</span>
          <h2 className="section-title">Change one line.</h2>
          <p className="lede">
            The last three weeks repeated across a year, then the same year with this habit at a different rate.
            Everything else stays where the days left it.
          </p>
        </div>
        <Confidence value={habit.confidence} />
      </div>

      <div className="fork-controls">
        <label className="field">
          <span className="field__label">Habit</span>
          <select className="select" value={habit.habit} onChange={(event) => chooseHabit(event.target.value)}>
            {eligible.map((item) => (
              <option key={item.habit} value={item.habit}>
                {item.label} · {item.polarity === "good" ? "Good" : "Bad"}
              </option>
            ))}
          </select>
          <span className="field__help">
            {habit.happenedDays} of {habit.observedDays} reading days.
          </span>
        </label>
        <label className="field fork-target">
          <span className="field__label">
            Days a week <output htmlFor="fork-target">{target.toFixed(1)}</output>
          </span>
          <input
            id="fork-target"
            className="range"
            type="range"
            min={0}
            max={GATE_DAYS}
            step={0.5}
            value={target}
            onChange={(event) => setTargets((current) => ({ ...current, [habit.habit]: Number(event.target.value) }))}
            aria-describedby="fork-target-help"
          />
          <span className="field__help" id="fork-target-help">
            Whole or half days. As written: {perWeek(habit.rate).toFixed(1)} a week.
          </span>
        </label>
      </div>

      <div className="fork-cards">
        <div className="fork-card fork-card--now">
          <span className="eyebrow">As written</span>
          <span className="fork-card__rate">{perWeek(habit.rate).toFixed(1)} days a week</span>
          <div className="fork-card__value">
            <RollingNumber value={fork.currentDays} places={3} />
            <span>days a year</span>
          </div>
          <p>The last three weeks, repeated for a year. No improvement, no correction.</p>
        </div>
        <div className="fork-card fork-card--changed">
          <span className="eyebrow">With this change</span>
          <span className="fork-card__rate">{target.toFixed(1)} days a week</span>
          <div className="fork-card__value">
            <RollingNumber value={fork.changedDays} places={3} />
            <span>days a year</span>
          </div>
          <p>
            {Math.round(fork.deltaDays) > 0 ? "+" : ""}
            {Math.round(fork.deltaDays)} day{Math.abs(Math.round(fork.deltaDays)) === 1 ? "" : "s"} a year against the
            line above.
          </p>
        </div>
      </div>

      <ForkField
        observed={evidence.window.map((date) => habit.observations.some((obs) => obs.date === date))}
        target={target}
        habitLabel={habit.label}
      />

      <p className="fork-field__legend">
        <span>
          <i className="legend-mark" /> as written
        </span>
        <span>
          <i className="legend-mark legend-mark--changed" /> with this change
        </span>
        <span>Drag the seam, or use the arrow keys.</span>
      </p>

      <div className="fork-caveat">
        <strong>This is arithmetic, not prophecy.</strong>
        <p>
          Every other habit is held constant. Morrow cannot know what this change displaces, what the next three weeks
          hold, or what your body will do. The number is a description of a rate, not a promise about a life.
        </p>
      </div>

      <details className="sources">
        <summary>
          The {habit.observations.length} sentence{habit.observations.length === 1 ? "" : "s"} behind this line
        </summary>
        <div className="source-list">
          {habit.observations.map((obs) => (
            <Source key={obs.id} obs={obs} />
          ))}
        </div>
      </details>

      <div className="cluster fork-actions">
        <button className="btn btn--primary" type="button" onClick={startTest} disabled={!tradeValidTarget(target)}>
          Test this for seven days
        </button>
        {activeTest ? <span className="mono faint">Starting this closes the running test as stopped.</span> : null}
      </div>

      <TestList tests={data.tests} observations={data.observations} readingDates={readDates} today={today} />
    </div>
  );
}
