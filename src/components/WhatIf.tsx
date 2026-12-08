import { useMemo, useState } from "react";
import { Banner, Confidence, Source } from "./common";
import { ForkField } from "./ForkField";
import { RollingNumber } from "./RollingNumber";
import { addDays } from "../lib/dates";
import { getEntitlement } from "../lib/entitlement";
import { getEvidence, perWeek, readingDates, type HabitEvidence } from "../lib/frequency";
import { tradeValidTarget } from "../lib/trade";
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

/** Compare the observed rate with a user-selected weekly target. */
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
        <span className="eyebrow">Rate comparison · not yet</span>
        <h2 className="section-title">Seven days first.</h2>
        <p className="lede">
          Rate comparison opens after seven calendar days. You’re on day {woven} of {GATE_DAYS}. A blank day does not reset the count.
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
        <span className="eyebrow">Rate comparison · a product boundary</span>
        <h2 className="section-title">Rate comparison is unavailable.</h2>
        <p className="lede">
          The rate comparison is available below age 60. You can still write and explore your patterns, history and calendar.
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
          title="The rate comparison is part of the paid journal."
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

  if (eligible.length === 0 || !habit) {
    return (
      <div className="not-enough">
        <span className="eyebrow">Rate comparison · not yet</span>
        <h2 className="section-title">Not enough evidence yet.</h2>
        <p className="lede">
          You have {evidence.readingDays} day{evidence.readingDays === 1 ? "" : "s"} with a reading. A comparison needs at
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
          <span className="eyebrow">One habit · two rates</span>
          <h2 className="section-title">Compare your target.</h2>
          <p className="lede">
            Choose a weekly target and compare it with how often you recorded this habit in the last three weeks.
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
            Whole or half days. Recorded: {perWeek(habit.rate).toFixed(1)} a week.
          </span>
        </label>
      </div>

      <div className="fork-cards">
        <div className="fork-card fork-card--now">
          <span className="eyebrow">Recorded</span>
          <span className="fork-card__rate">{perWeek(habit.rate).toFixed(1)} days a week</span>
          <div className="fork-card__value">
            <RollingNumber value={habit.rate * 100} places={3} />
            <span>%</span>
          </div>
          <p>Share of saved reading days with this habit.</p>
        </div>
        <div className="fork-card fork-card--changed">
          <span className="eyebrow">Your target</span>
          <span className="fork-card__rate">{target.toFixed(1)} days a week</span>
          <div className="fork-card__value">
            <RollingNumber value={(target / 7) * 100} places={3} />
            <span>%</span>
          </div>
          <p>Share of a seven-day week you selected.</p>
        </div>
      </div>

      <ForkField
        observed={habit.rate}
        target={target}
        habitLabel={habit.label}
      />

      <p className="fork-field__legend">
        <span>
          <i className="legend-mark" /> recorded
        </span>
        <span>
          <i className="legend-mark legend-mark--changed" /> target
        </span>
        <span>Drag the seam, or use the arrow keys.</span>
      </p>

      <div className="fork-caveat">
        <strong>How the rates compare</strong>
        <p>
          You mentioned this habit on {habit.happenedDays} of {habit.observedDays} reading days. The slider sets your own target. Moving it leaves your journal unchanged.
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
