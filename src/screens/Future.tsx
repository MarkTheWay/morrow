import { useMemo, useState } from "react";
import { Shell } from "../components/Shell";
import { Banner, Source } from "../components/common";
import { DomainField } from "../components/DomainField";
import { FocusNote } from "../components/FocusNote";
import { WhatIf } from "../components/WhatIf";
import { buildDomainViews, futureSummary } from "../lib/domains";
import { getEvidence } from "../lib/frequency";
import { getFocusEvidence } from "../lib/focus";
import { buildScenarios, type ScenarioView } from "../lib/scenarios";
import { isSampleRoute } from "../lib/route";
import { releaseFocus, resumeFuture, setFocus, useMorrow } from "../state/store";
import { useToday } from "../lib/useToday";
import type { DomainId, Focus } from "../lib/types";

function DomainDetail({
  domain,
  scenarios,
  focus,
  onTry,
  onRelease,
  base,
}: {
  domain: ReturnType<typeof buildDomainViews>[number];
  scenarios: ScenarioView[];
  focus: Focus | null;
  onTry: (scenario: ScenarioView) => void;
  onRelease: (scenario: ScenarioView) => void;
  base: string;
}) {
  const observations = domain.habits.flatMap((habit) => habit.observations);
  const unique = [...new Map(observations.map((obs) => [obs.id, obs])).values()];
  return (
    <section className="domain-detail" aria-live="polite" aria-label={`${domain.label} in detail`}>
      <header className="domain-detail__head">
        <div>
          <span className="eyebrow">{domain.label}</span>
          <h2 className="section-title">{domain.directionLabel}.</h2>
          <p className="domain-detail__lede">{domain.directionCopy}</p>
        </div>
        <span className={`chip domain-chip domain-chip--${domain.direction}`}>{domain.directionLabel}</span>
      </header>

      <p className="domain-detail__evidence">{domain.evidenceCopy}</p>

      {domain.currentShare !== null ? (
        <div className="domain-shape" aria-label="Current and potential shape">
          <div className="domain-shape__stat">
            <span className="domain-shape__label">Current</span>
            <strong>
              {domain.goodDays} <span>/ {domain.readingDays}</span>
            </strong>
            <small>reading days with a good habit</small>
          </div>
          <div className="domain-shape__stat domain-shape__stat--potential">
            <span className="domain-shape__label">Potential</span>
            <strong>
              {domain.activeDays} <span>/ {domain.readingDays}</span>
            </strong>
            <small>
              {domain.badOnlyDays
                ? `if the ${domain.badOnlyDays} bad-only ${domain.badOnlyDays === 1 ? "day" : "days"} were good`
                : "no bad-only days here"}
            </small>
          </div>
        </div>
      ) : null}

      {domain.habits.length ? (
        <ul className="domain-habits">
          {domain.habits.map((habit) => (
            <li className="domain-habit" key={habit.habit}>
              <span className={`domain-habit__dot domain-habit__dot--${habit.polarity}`} aria-hidden="true" />
              <div className="domain-habit__body">
                <div className="domain-habit__name">
                  <strong>{habit.label}</strong>
                  <span className="mono faint">
                    {habit.happenedDays} of {domain.readingDays} {domain.readingDays === 1 ? "day" : "days"}
                    {domain.readingDays >= 3
                      ? ` · ${habit.ratePerWeek.toFixed(1)} a week`
                      : " · too few days for a rate"}
                  </span>
                </div>
                <p className="domain-habit__unit">
                  Counted as {habit.unit}. {habit.polarity === "good" ? "Good" : "Bad"} describes the habit, never you.
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="domain-detail__quiet">
          Nothing has landed here yet. That is silence, not a zero; the domain waits for a sentence.
        </p>
      )}

      {scenarios.length ? (
        <section className="scenario-block" aria-labelledby={`scenario-${domain.id}`}>
          <div className="scenario-block__head">
            <span className="eyebrow" id={`scenario-${domain.id}`}>
              What this could mean
            </span>
            <span className="mono faint">A possibility, not a prediction</span>
          </div>
          <div className="scenario-grid">
            {scenarios.map((scenario) => (
              <article
                className={`scenario-card scenario-card--${scenario.polarity}`}
                key={scenario.id}
                aria-label={`${scenario.title}: a general possibility`}
              >
                <span className="scenario-card__lane">
                  {scenario.polarity === "good" ? "Good habit" : "Bad habit"}
                </span>
                <h3 className="scenario-card__title">{scenario.title}</h3>
                <p className="scenario-card__possibility">{scenario.possibility}</p>
                <p className="scenario-card__evidence mono faint">
                  {scenario.label} appears on {scenario.happenedDays} of {scenario.readingDays} reading days.
                </p>
                <p className="scenario-card__limit">{scenario.limit}</p>
                {scenario.experiment ? (
                  <div className="scenario-card__choice">
                    <p className="scenario-card__idea">
                      <span>One thing you could try</span>
                      {scenario.experiment}
                    </p>
                    <button
                      className="btn btn--secondary btn--sm scenario-card__try"
                      type="button"
                      id={`scenario-try-${scenario.id}`}
                      onClick={() =>
                        focus?.habit === scenario.habit ? onRelease(scenario) : onTry(scenario)
                      }
                      aria-label={
                        focus?.habit === scenario.habit
                          ? `Let it go: ${scenario.label}`
                          : `Try this: ${scenario.label}`
                      }
                    >
                      {focus?.habit === scenario.habit ? "Let it go" : "Try this"}
                    </button>
                    <span className="scenario-card__optional">Optional. Not advice.</span>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
          <p className="scenario-block__note">
            These lines come from a short, general list the app owns. They are not a forecast for you, not a diagnosis,
            and not a promise. The journal cannot know what else is happening in your life.
          </p>
        </section>
      ) : null}

      {domain.direction !== "quiet" ? (
        <>
          <div className="horizon-grid">
            {domain.horizons.map((horizon) => (
              <div className="horizon" key={horizon.label}>
                <span className="horizon__label">{horizon.label}</span>
                <p>{horizon.copy}</p>
              </div>
            ))}
          </div>

          <p className="domain-caveat">
            These are counts at the rate you wrote, not promises. The last three weeks repeated is a description, not a
            forecast. A day without a reading stays silent.
          </p>
        </>
      ) : domain.habits.length ? (
        <p className="domain-horizons-wait">
          A horizon opens when this part of life has at least three reading days. One day is a lens, not a direction.
        </p>
      ) : null}

      {unique.length ? (
        <details className="sources domain-sources">
          <summary>
            The {unique.length} sentence{unique.length === 1 ? "" : "s"} behind this domain
          </summary>
          <div className="source-list">
            {unique.map((obs) => (
              <Source key={obs.id} obs={obs} />
            ))}
          </div>
        </details>
      ) : null}

      <div className="cluster domain-detail__actions">
        <a className="btn btn--secondary" href={`${base}/history`}>
          See the days
        </a>
        <a className="btn btn--ghost" href={`${base}/today`}>
          Write today
        </a>
      </div>
    </section>
  );
}

export function Future() {
  const { data } = useMorrow();
  const today = useToday();
  const sample = isSampleRoute();
  const base = sample ? "#/sample" : "#";
  const evidence = useMemo(() => getEvidence(data, today), [data, today]);
  const domains = useMemo(() => buildDomainViews(evidence), [evidence]);
  const scenarios = useMemo(() => buildScenarios(evidence.habits), [evidence]);
  const [chosen, setChosen] = useState<DomainId | null>(null);
  const [focusStatus, setFocusStatus] = useState("");
  const focus = data.focus;
  const focusEvidence = useMemo(
    () => (focus ? getFocusEvidence(data, focus, today) : null),
    [data, focus, today],
  );
  const selectedId = chosen ?? domains.find((domain) => domain.habits.length > 0)?.id ?? domains[0].id;
  const active = domains.find((domain) => domain.id === selectedId) ?? domains[0];
  const readingDays = evidence.readingDays;

  function letGo() {
    const label = focus?.label ?? "this experiment";
    releaseFocus();
    setFocusStatus(`You let ${label} go. You can choose another experiment.`);
    window.requestAnimationFrame(() => document.getElementById("future-title")?.focus());
  }

  function tryScenario(scenario: ScenarioView) {
    setFocus({
      habit: scenario.habit,
      label: scenario.label,
      replacement: scenario.experiment,
      startDate: today,
      createdAt: new Date().toISOString(),
      sample,
    });
    setFocusStatus(`${scenario.label} is now your experiment. The note is above the field.`);
    window.requestAnimationFrame(() => {
      document.getElementById(`scenario-try-${scenario.id}`)?.focus();
    });
  }

  function releaseScenario(scenario: ScenarioView) {
    releaseFocus();
    setFocusStatus(`You let ${scenario.label} go. You can choose another experiment.`);
    window.requestAnimationFrame(() => {
      document.getElementById(`scenario-try-${scenario.id}`)?.focus();
    });
  }

  return (
    <Shell
      active="future"
      crumbs="Future"
      actions={
        <a className="link link--quiet" href={`${base}/today`}>
          Write today
        </a>
      }
    >
      <div className="page page--wide future-page">
        <p className="sr-only" role="status">
          {focusStatus}
        </p>
        <header className="future-head">
          <div>
            <span className="eyebrow">
              The future · {readingDays} reading day{readingDays === 1 ? "" : "s"} · the last three weeks
            </span>
            <h1 className="page-title" id="future-title" tabIndex={-1}>
              Where the days could lead.
            </h1>
            <p className="lede">
              Seven parts of a life, drawn from what you actually wrote. The violet shape is now; the cream outline is
              the possibility if the bad-only days were good. Open a part to see the habits, the sentences behind them,
              and one cautious line about what a repeated pattern could mean.
            </p>
          </div>
          <div className="future-head__aside">
            <span className="reading-reader">Evidence and possibility</span>
            <span className="mono faint">Not a prediction about you</span>
          </div>
        </header>

        {data.safety.futurePaused ? (
          <Banner
            tone="clay"
            title="The future is paused."
            actions={
              <div className="cluster">
                <button className="btn btn--secondary btn--sm" type="button" onClick={resumeFuture}>
                  Resume the future
                </button>
                <a className="btn btn--ghost btn--sm" href={`${base}/safety`}>
                  Support
                </a>
              </div>
            }
          >
            You chose to let the future wait. Nothing has been deleted, and you can resume whenever you want. Writing
            stays open.
          </Banner>
        ) : null}

        {readingDays === 0 ? (
          <Banner tone="quiet" title="One reading day starts this.">
            The field draws only from days you wrote and saved a reading for. A day without a reading is silence, not a
            zero.
          </Banner>
        ) : null}

        {focus && focusEvidence ? <FocusNote focus={focus} evidence={focusEvidence} onRelease={letGo} /> : null}

        <p className="sr-only">{futureSummary(domains)}</p>

        <div className="future-layout">
          <DomainField domains={domains} selected={active.id} onSelect={setChosen} />
          <DomainDetail
            domain={active}
            scenarios={scenarios.filter((scenario) => scenario.domain === active.id)}
            focus={focus}
            onTry={tryScenario}
            onRelease={releaseScenario}
            base={base}
          />
        </div>

        <details className="what-if">
          <summary>
            <span className="what-if__title">
              <span className="eyebrow">Optional</span>
              <strong>What if one habit changed?</strong>
            </span>
            <span className="what-if__hint">One habit, two rates, one year. Arithmetic, not prophecy.</span>
          </summary>
          <WhatIf base={base} sample={sample} />
        </details>

        <footer className="future-foot">
          <p>
            Morrow does not diagnose, predict disease, estimate a lifespan, or promise an outcome. A scenario is one
            general possibility, not a forecast about you. Every line begins with a sentence you wrote.
          </p>
          <div className="cluster">
            <a className="btn btn--secondary" href={`${base}/history`}>
              History
            </a>
            <a className="btn btn--ghost" href={`${base}/settings`}>
              Settings
            </a>
          </div>
        </footer>
      </div>
    </Shell>
  );
}
