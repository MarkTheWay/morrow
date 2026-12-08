import { useState } from "react";
import { Banner } from "../components/common";
import { COUNTRY_NAMES, resourcesFor, type Resource } from "../lib/safety";
import { formatLongDate, todayKey } from "../lib/dates";
import { logEvent } from "../lib/log";
import { isSampleRoute, navigate } from "../lib/route";
import { loadDraft } from "../lib/storage";
import { pauseFuture, resumeFuture, saveWithoutAnalysis, setCountry, useMorrow } from "../state/store";

type Mode = "high" | "ambiguous";

function ResourceCard({ resource }: { resource: Resource }) {
  const dial = /^[+0-9][0-9 ()-]{2,}$/.test(resource.number);
  return (
    <div className="resource">
      <span className="resource__name">{resource.name}</span>
      {resource.kind === "directory" ? (
        <a className="resource__number" href="https://findahelpline.com" target="_blank" rel="noreferrer">
          findahelpline.com
        </a>
      ) : dial ? (
        <a className="resource__number" href={`tel:${resource.number.replace(/[^+0-9]/g, "")}`}>
          {resource.number}
        </a>
      ) : (
        <span className="resource__number">{resource.number}</span>
      )}
      <span className="resource__note">{resource.note}</span>
    </div>
  );
}

export function Safety({ mode, date }: { mode: Mode; date: string | null }) {
  const { data } = useMorrow();
  const sample = isSampleRoute();
  const country = data.safety.country;
  const [message, setMessage] = useState("");
  const resources = resourcesFor(country);
  const entry = date ? data.entries.find((e) => e.date === date) : null;
  const draft = loadDraft();
  const text = entry?.text ?? (draft && (!date || draft.date === date) ? draft.text : "");
  const high = mode === "high";
  const canSave = Boolean(text.trim()) && (!date || date === todayKey());

  const crisis = resources.filter((r) => r.kind === "crisis" || r.kind === "directory");
  const domestic = resources.filter((r) => r.kind === "dv" || r.kind === "directory");
  const emergency = resources.filter((r) => r.kind === "emergency");

  function saveWithoutReading() {
    if (!canSave) {
      setMessage("There is no writing on this page to save. You can return to today and write when you are ready.");
      return;
    }
    saveWithoutAnalysis({ date: date ?? todayKey(), text, tier: high ? "high" : "ambiguous" });
    logEvent("info", "safety.saved_without_analysis", high ? "high" : "ambiguous");
    navigate("/today");
  }

  function resume() {
    resumeFuture();
    logEvent("info", "safety.future_resumed");
    navigate("/today");
  }

  function pause() {
    pauseFuture();
    logEvent("info", "safety.future_paused");
    setMessage("The future is paused. You can close this page and keep writing.");
  }

  return (
    <div className="safety-page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="safety-topbar">
        <a className="brand brand--small" href={`#${sample ? "/sample" : ""}/today`} aria-label="Morrow">
          <span className="brand__name">Morrow</span>
          <span className="brand__mark" aria-hidden="true" />
        </a>
        <a className="link link--quiet" href={`#${sample ? "/sample" : ""}/today`}>
          Close
        </a>
      </header>
      <main id="main" className="safety-wrap">
        <div className="safety-rule" aria-hidden="true" />
        <span className="chip chip--clay">{high ? "Before anything else" : "A hard moment"}</span>
        <h1 className="safety-title" style={{ marginTop: 18 }}>
          {high ? "Let's stop here for a moment." : "This sounds heavy."}
        </h1>
        <p className="safety-lede">
          {high
            ? "What you wrote sounds heavy. You do not have to explain anything to Morrow. Here are real places that can help, right now."
            : "You do not have to explain anything to Morrow. You can read the day, save it without analysis, or just sit with it. Real support is here either way."}
        </p>
        <p className="safety-note">
          Morrow is not a crisis service. If you are in immediate danger, call your local emergency number. You can
          still save today&apos;s writing without analysis, and the future will wait.
          {date ? ` This page is about ${formatLongDate(date)}.` : ""}
        </p>

        {message ? (
          <Banner tone="quiet" title="One thing at a time.">
            {message}
          </Banner>
        ) : null}

        <div className="country-row">
          <label className="mono faint" htmlFor="safety-country">
            Country
          </label>
          <select
            className="select"
            id="safety-country"
            value={country}
            onChange={(event) => {
              const value = event.target.value as typeof country;
              setCountry(value);
              logEvent("info", "safety.country.changed");
            }}
          >
            {Object.entries(COUNTRY_NAMES).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <p className="mono faint country-note">
          Showing support for <span>{COUNTRY_NAMES[country]}</span>. Change the country if this is not where you are.
        </p>

        <section className="resource-section" aria-labelledby="crisis-head">
          <div className="resource-section__head">
            <h2 id="crisis-head">Talk to someone now</h2>
            <span className="mono faint">24/7 · free</span>
          </div>
          <div className="resource-grid">
            {crisis.map((resource) => (
              <ResourceCard key={`${resource.name}-${resource.country}`} resource={resource} />
            ))}
            {crisis.length === 0 ? (
              <div className="resource">
                <span className="resource__name">Find a helpline</span>
                <a className="resource__number" href="https://findahelpline.com" target="_blank" rel="noreferrer">
                  findahelpline.com
                </a>
                <span className="resource__note">A directory of verified support lines by country.</span>
              </div>
            ) : null}
          </div>
        </section>

        <section className="resource-section" aria-labelledby="dv-head">
          <div className="resource-section__head">
            <h2 id="dv-head">If someone is hurting you</h2>
            <span className="mono faint">Domestic violence</span>
          </div>
          <div className="resource-grid">
            {domestic.map((resource) => (
              <ResourceCard key={`${resource.name}-${resource.country}`} resource={resource} />
            ))}
            {domestic.length === 0 ? (
              <div className="resource">
                <span className="resource__name">Find a helpline</span>
                <a className="resource__number" href="https://findahelpline.com" target="_blank" rel="noreferrer">
                  findahelpline.com
                </a>
                <span className="resource__note">A directory of verified support lines by country.</span>
              </div>
            ) : null}
          </div>
        </section>

        <section className="resource-section" aria-labelledby="emergency-head">
          <div className="resource-section__head">
            <h2 id="emergency-head">Immediate danger</h2>
            <span className="mono faint">Emergency services</span>
          </div>
          <div className="resource-grid">
            {emergency.map((resource) => (
              <ResourceCard key={`${resource.name}-${resource.country}`} resource={resource} />
            ))}
            {emergency.length === 0 ? (
              <div className="resource">
                <span className="resource__name">Local emergency services</span>
                <span className="resource__number">Your local emergency number</span>
                <span className="resource__note">If you or someone else is in immediate danger.</span>
              </div>
            ) : null}
          </div>
        </section>

        <div className="safety-actions">
          <button className="btn btn--primary" type="button" onClick={saveWithoutReading} disabled={!canSave}>
            Save {date && date !== todayKey() ? "that day's" : "today's"} writing without analysis
          </button>
          {high && !data.safety.futurePaused ? (
            <button className="btn btn--secondary" type="button" onClick={pause}>
              Pause the future
            </button>
          ) : null}
          {data.safety.futurePaused ? (
            <button className="btn btn--secondary" type="button" onClick={resume}>
              I&apos;m safe right now · resume the future
            </button>
          ) : null}
          <a className="btn btn--ghost" href={`#${sample ? "/sample" : ""}/today`}>
            Return to writing
          </a>
          {!high && date ? (
            <a className="btn btn--ghost" href={`#${sample ? "/sample" : ""}/reading/${date}`}>
              Read my day
            </a>
          ) : null}
          {!canSave ? (
            <span className="mono faint">
              {date && date !== todayKey()
                ? "A past day cannot be changed here. The writing it had is already kept."
                : "There is no writing to save on this page."}
            </span>
          ) : null}
        </div>
        <p className="mono faint" style={{ marginTop: 18 }}>
          {data.safety.futurePaused
            ? `The future is paused${data.safety.pausedAt ? ` since ${formatLongDate(data.safety.pausedAt.slice(0, 10))}` : ""}.`
            : "The future is not paused. This page did not change the entry."}{" "}
          Crisis text is not used in any number. This pause and any resume are dated.
        </p>
      </main>
      <div className="safety-dock">
        <button className="btn btn--primary" type="button" onClick={saveWithoutReading} disabled={!canSave}>
          Save without analysis
        </button>
        {data.safety.futurePaused ? (
          <button className="btn btn--secondary" type="button" onClick={resume}>
            I&apos;m safe · resume
          </button>
        ) : (
          <a className="btn btn--secondary" href={`#${sample ? "/sample" : ""}/today`}>
            Return to writing
          </a>
        )}
      </div>
    </div>
  );
}
