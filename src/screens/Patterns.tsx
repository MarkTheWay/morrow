import { ReplacementPicker } from "../components/ReplacementPicker";
import { useMemo, useState } from "react";
import { Shell } from "../components/Shell";
import { Banner, Source } from "../components/common";
import { DomainField } from "../components/DomainField";
import { FocusNote } from "../components/FocusNote";
import { WhatIf } from "../components/WhatIf";
import { buildDomainViews, patternsSummary } from "../lib/domains";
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

      {domain.goodShare !== null ? (
        <div className="domain-shape" aria-label="Days with recorded habits">
          <div className="domain-shape__stat">
            <span className="domain-shape__label">Good habits</span>
            <strong>
              {domain.goodDays} <span>/ {domain.readingDays}</span>
            </strong>
            <small>reading days with a good habit</small>
          </div>
          <div className="domain-shape__stat domain-shape__stat--potential">
            <span className="domain-shape__label">Any habit</span>
            <strong>
              {domain.activeDays} <span>/ {domain.readingDays}</span>
            </strong>
            <small>reading days with any habit in this area</small>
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
              In your words
            </span>
            <span className="mono faint">From saved readings</span>
          </div>
          <div className="scenario-grid">
            {scenarios.map((scenario) => (
              <article
                className={`scenario-card scenario-card--${scenario.polarity}`}
                key={scenario.id}
                aria-label={`${scenario.title}: saved entry`}
              >
                <span className="scenario-card__lane">
                  {scenario.polarity === "good" ? "Good habit" : "Bad habit"}
                </span>
                <h3 className="scenario-card__title">{scenario.title}</h3>
                <p className="scenario-card__possibility">“{scenario.observations[0].quote}”</p>
                <p className="scenario-card__evidence mono faint">
                  {scenario.label} appears on {scenario.happenedDays} of {scenario.readingDays} reading days.
                </p>
                {scenario.polarity === "good" && scenario.possibility && (
                  <p className="scenario-reflection">{scenario.possibility}</p>
                )}
                {scenario.experiment ? (
                  <div className="scenario-card__choice">
                    {focus?.habit === scenario.habit ? (
                      <>
                        <p className="scenario-card__idea">{focus.replacement}</p>
                        <button className="btn btn--secondary btn--sm" type="button"
                          id={`scenario-try-${scenario.id}`} onClick={() => onRelease(scenario)}
                          aria-label={`Let it go: ${scenario.label}`}>Let it go</button>
                      </>
                    ) : (
                      <ReplacementPicker habit={scenario.habit} label={scenario.label}
                        quote={scenario.observations[0].quote} match={scenario.observations[0].match}
                        buttonId={`scenario-try-${scenario.id}`} action={focus ? "Replace experiment" : "Try this"}
                        onChoose={experiment => onTry({ ...scenario, experiment })} />
                    )}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {domain.direction === "quiet" && domain.habits.length ? (
        <p className="domain-horizons-wait">The chart needs at least three saved reading days.</p>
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

export function Patterns() {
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

  if (!readingDays && !focus && !data.safety.futurePaused) {
    const hasEntries = data.entries.some((entry) => entry.text.trim());
    return (
      <Shell active="patterns" crumbs="Patterns">
        <div className="page future-page">
          <header className="future-head">
            <div>
              <span className="eyebrow">Patterns</span>
              <h1 className="page-title" id="future-title" tabIndex={-1}>
                {hasEntries ? "No recent readings." : "No entries yet."}
              </h1>
              <p className="lede">
                {hasEntries
                  ? "Patterns uses readings saved in the last three weeks. Your earlier entries are still in History."
                  : "Write a few lines about your day. Save your first reading to see the habits you mentioned here."}
              </p>
            </div>
          </header>
          <div className="cluster">
            <a className="btn btn--primary" href={`${base}/today`}>
              {hasEntries ? "Open today" : "Write my first entry"}
            </a>
            {hasEntries ? <a className="link" href={`${base}/history`}>History</a> : null}
          </div>
        </div>
      </Shell>
    );
  }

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
      active="patterns"
      crumbs="Patterns"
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
              Patterns · {readingDays} reading day{readingDays === 1 ? "" : "s"} · the last three weeks
            </span>
            <h1 className="page-title" id="future-title" tabIndex={-1}>
              Patterns in your days.
            </h1>
            <p className="lede">
              Choose an area to see which habits came up, how often you mentioned them and the sentences they came from.
            </p>
          </div>
          <div className="future-head__aside">
            <span className="reading-reader">Seven areas of life</span>
            <span className="mono faint">Based on saved readings</span>
          </div>
        </header>

        {data.safety.futurePaused ? (
          <Banner
            tone="clay"
            title="Patterns are paused."
            actions={
              <div className="cluster">
                <button className="btn btn--secondary btn--sm" type="button" onClick={resumeFuture}>
                  Resume Patterns
                </button>
                <a className="btn btn--ghost btn--sm" href={`${base}/safety`}>
                  Support
                </a>
              </div>
            }
          >
            Your entries are still here. You can keep writing and resume Patterns whenever you’re ready.
          </Banner>
        ) : null}

        {readingDays === 0 ? (
          <Banner tone="quiet" title="One reading day starts this.">
            The field draws only from days you wrote and saved a reading for. A day without a reading is silence, not a
            zero.
          </Banner>
        ) : null}

        {focus && focusEvidence ? <FocusNote focus={focus} evidence={focusEvidence} onRelease={letGo} /> : null}

        <p className="sr-only">{patternsSummary(domains)}</p>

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
              <strong>Compare weekly rates</strong>
            </span>
            <span className="what-if__hint">Compare a habit with a target you choose.</span>
          </summary>
          <WhatIf base={base} sample={sample} />
        </details>

        <footer className="future-foot">
          <p>
            Only days with a saved reading count. If you mentioned a habit several times in one day, it counts once.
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
