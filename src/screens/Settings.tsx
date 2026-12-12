import { useState } from "react";
import { accountEmail, accountId, signOut } from "../lib/account";
import { Shell } from "../components/Shell";
import { Banner } from "../components/common";
import { getEntitlement } from "../lib/entitlement";
import { buildJsonExport, buildMarkdownExport, downloadFile } from "../lib/export";
import { formatShortDate, todayKey } from "../lib/dates";
import { logEvent } from "../lib/log";
import { COUNTRY_NAMES } from "../lib/safety";
import { aiFailureMessage, testConnection } from "../lib/ai";
import { isSampleRoute, navigate } from "../lib/route";
import { deleteEverything, saveProfile, setCountry, setSubscription, useMorrow } from "../state/store";
import { MONTHLY_CENTS, YEARLY_CENTS } from "../lib/types";

type Message = { tone: "moss" | "clay" | "quiet"; title: string; body: string } | null;

function price(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function Settings() {
  const [logoutFailed, setLogoutFailed] = useState(false);
  const { data } = useMorrow();
  const sample = isSampleRoute();
  const access = getEntitlement(data);
  const [name, setName] = useState(data.profile.name);
  const [birthYear, setBirthYear] = useState(data.profile.birthYear ? String(data.profile.birthYear) : "");
  const [country, setCountryValue] = useState(data.safety.country);
  const [youMessage, setYouMessage] = useState<Message>(null);

  const [aiMessage, setAiMessage] = useState<Message>(null);
  const [testing, setTesting] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [privacyMessage, setPrivacyMessage] = useState<Message>(null);

  const currentYear = new Date().getFullYear();

  function saveYou() {
    setYouMessage(null);
    const trimmed = name.trim();
    if (trimmed.length > 60) {
      setYouMessage({ tone: "clay", title: "That name is too long.", body: "Use 60 characters or fewer." });
      return;
    }
    let year: number | null = null;
    if (birthYear.trim()) {
      year = Number(birthYear);
      if (!Number.isInteger(year) || year < 1900 || year > currentYear) {
        setYouMessage({
          tone: "clay",
          title: "Check the birth year.",
          body: "Use a four-digit year between 1900 and this year, or leave it blank to remove the age cap.",
        });
        return;
      }
    }
    saveProfile({ name: trimmed, birthYear: year });
    setCountry(country);
    setYouMessage({
      tone: "moss",
      title: "Saved in this browser.",
      body: year === null ? "The age cap is off; the rate comparison will show at any age." : "The rate comparison stops at age 60.",
    });
    logEvent("info", "profile.saved");
  }

  async function checkAi() {
    setAiMessage(null);
    setTesting(true);
    try {
      await testConnection();
      setAiMessage({
        tone: "moss",
        title: "The reading service answered.",
        body: "No journal text was sent; the check only asked for the word ok.",
      });
    } catch (error) {
      logEvent("warn", "ai.test.failed", error instanceof Error ? error.message : "unknown");
      setAiMessage({ tone: "clay", title: "The reading service did not answer.", body: aiFailureMessage(error) });
    } finally {
      setTesting(false);
    }
  }

  function exportJson() {
    if (sample) {
      setPrivacyMessage({
        tone: "clay",
        title: "Sample days are not exported.",
        body: "Start a journal to export your own writing. Sample mode never touches an export.",
      });
      return;
    }
    downloadFile(`morrow-export-${todayKey()}.json`, buildJsonExport(data), "application/json");
    setPrivacyMessage({
      tone: "moss",
      title: `morrow-export-${todayKey()}.json`,
      body: "Includes entries, observations, sources, tests, your chosen experiment, subscription and safety. No key or secret is included.",
    });
  }

  function exportMarkdown() {
    if (sample) {
      setPrivacyMessage({
        tone: "clay",
        title: "Sample days are not exported.",
        body: "Start a journal to export your own writing. Sample mode never touches an export.",
      });
      return;
    }
    downloadFile(`morrow-${todayKey()}.md`, buildMarkdownExport(data), "text/markdown");
    setPrivacyMessage({
      tone: "moss",
      title: `morrow-${todayKey()}.md`,
      body: "A readable diary with your habit lines, their sentences and your chosen experiment. No key or secret is included.",
    });
  }

  function removeEverything() {
    if (deleteText !== "DELETE" || sample) return;
    deleteEverything();
    navigate("/welcome");
  }

  return (
    <Shell
      active="settings"
      crumbs="Settings · You, the reader, privacy"
      actions={
        <a className="link link--quiet" href={`#${sample ? "/sample" : ""}/today`}>
          Back to today
        </a>
      }
    >
      <div className="page page--wide">
        <div className="page-header">
          <span className="eyebrow">What Morrow keeps</span>
          <h1 className="page-title" style={{ marginTop: 12 }}>
            Settings.
          </h1>
          <p className="lede" style={{ marginTop: 14 }}>
            What stays in this browser, what can leave it, and how to take it with you.
          </p>
        </div>

        {accountId && !sample && (
          <Banner tone="quiet" title={<span style={{ overflowWrap: "anywhere" }}>{accountEmail || "Signed in"}</span>}
            actions={<button className="btn btn--secondary" onClick={() => void signOut().catch(() => setLogoutFailed(true))}>Sign out</button>}>
            Signing out keeps your entries in this browser. Deleting journal data leaves your sign-in account active.
            {logoutFailed && <span role="alert"> Sign-out failed. Please try again.</span>}
          </Banner>
        )}
        {sample ? (
          <Banner tone="quiet" title="Sample days.">
            Changes here are temporary and never touch your journal, trial or exports.
          </Banner>
        ) : null}
        {youMessage ? (
          <Banner tone={youMessage.tone} title={youMessage.title}>
            {youMessage.body}
          </Banner>
        ) : null}
        {privacyMessage ? (
          <Banner tone={privacyMessage.tone} title={privacyMessage.title}>
            {privacyMessage.body}
          </Banner>
        ) : null}

        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings sections">
            <button type="button" className="settings-nav__button" onClick={() => scrollTo("you")}>
              You
            </button>
            <button type="button" className="settings-nav__button" onClick={() => scrollTo("ai")}>
              AI reader
            </button>
            <button type="button" className="settings-nav__button" onClick={() => scrollTo("privacy")}>
              Privacy
            </button>
            <button type="button" className="settings-nav__button" onClick={() => scrollTo("plan")}>
              Plan
            </button>
          </nav>

          <div className="settings-content">
            <section className="settings-section" id="you">
              <div className="settings-section__head">
                <h2>You</h2>
                <p>Only what the journal needs. Nothing is required except a start.</p>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Name</strong>
                  <span>Used on the welcome-back line. Optional.</span>
                </div>
                <div className="setting-row__control">
                  <input
                    className="input"
                    value={name}
                    maxLength={60}
                    onChange={(event) => setName(event.target.value)}
                    aria-label="Name"
                    autoComplete="given-name"
                  />
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Birth year</strong>
                  <span>Used only to stop the rate comparison at age 60. Year precision; no birthday is stored.</span>
                </div>
                <div className="setting-row__control">
                  <input
                    className="input"
                    value={birthYear}
                    inputMode="numeric"
                    maxLength={4}
                    onChange={(event) => setBirthYear(event.target.value.replace(/[^0-9]/g, ""))}
                    aria-label="Birth year"
                    autoComplete="bday-year"
                  />
                  <span className="field__help">Remove it to show the rate comparison at any age. The cap is a product boundary, not a health estimate.</span>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Country for support</strong>
                  <span>Chooses the crisis and domestic-violence numbers shown. Never guessed.</span>
                </div>
                <div className="setting-row__control">
                  <select
                    className="select"
                    value={country}
                    onChange={(event) => setCountryValue(event.target.value as typeof country)}
                    aria-label="Country for support"
                  >
                    {Object.entries(COUNTRY_NAMES).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="cluster">
                <button className="btn btn--primary" type="button" onClick={saveYou}>
                  Save changes
                </button>
                <span className="mono faint">Saved locally</span>
              </div>
            </section>

            <section className="settings-section" id="ai">
              <div className="settings-section__head">
                <h2>The AI reader</h2>
                <p>Always on. It reads the page you ask it to read; the on-device fallback keeps the loop working if it cannot.</p>
              </div>
              <div className="banner banner--quiet">
                <div className="banner__content">
                  <span className="banner__title">What leaves this browser.</span>
                  <span className="banner__body">
                    When you press <strong>Read the day</strong>, the page (up to 6,000 characters), up to 14 earlier
                    pages (up to 6,000 characters in total) and the habit names already in your history go through
                    Morrow&apos;s server route to the DeepSeek model served by Numes. If that model is at capacity, a
                    Cloudflare Workers AI model may read the same request. Your name, birth year, country and settings
                    are never sent. No key is stored in this browser. Pages that stop at the safety screen never leave
                    this device; the on-device fallback reads them here. A voice note sends its audio once through the
                    same server route to Cloudflare&apos;s Whisper model to become text; the recording is never stored.
                  </span>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Always on</strong>
                  <span>
                    The reader is the main loop, not an optional mode. It reads every page that passes the safety check
                    and the size limit.
                  </span>
                </div>
                <div className="setting-row__control">
                  <span className="chip chip--moss">Always on</span>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Check the connection</strong>
                  <span>The check sends no journal text; it asks the model for the word ok.</span>
                </div>
                <div className="setting-row__control">
                  <button className="btn btn--secondary" type="button" onClick={checkAi} disabled={testing}>
                    {testing ? "Checking…" : "Check the connection"}
                  </button>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Fallback</strong>
                  <span>
                    If the route is missing, at capacity, slow or returns something unusable, the on-device reading is
                    shown and the day can still close.
                  </span>
                </div>
                <div className="setting-row__control">
                  <span className="mono faint">Always available</span>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Voice notes</strong>
                  <span>
                    Speak instead of typing. The audio is sent once through this server to Cloudflare&apos;s Whisper
                    model, the words come back for you to fix, and the recording is never stored or logged.
                  </span>
                </div>
                <div className="setting-row__control">
                  <span className="mono faint">On</span>
                </div>
              </div>

              {aiMessage ? (
                <Banner tone={aiMessage.tone} title={aiMessage.title}>
                  {aiMessage.body}
                </Banner>
              ) : null}
            </section>

            <section className="settings-section" id="privacy">
              <div className="settings-section__head">
                <h2>Privacy</h2>
                <p>Plain words, not a promise the browser cannot keep.</p>
              </div>
              <div className="banner banner--quiet">
                <div className="banner__content">
                  <span className="banner__title">Stored unencrypted in this browser.</span>
                  <span className="banner__body">
                    No analytics. Morrow&apos;s server sees your words only when you press Read the day,
                    and sees your audio only when you record a voice note. Anyone with access to this device or its
                    browser extensions may be able to read your journal. Use a device passcode and a browser profile you
                    trust.
                  </span>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>What stays</strong>
                  <span>
                    The journal itself stays in this browser, unencrypted. Export a copy you control, or delete
                    everything from this page.
                  </span>
                </div>
                <div className="setting-row__control">
                  <a className="link link--moss" href={`#${sample ? "/sample" : ""}/calendar`}>
                    Review the days
                  </a>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Export everything</strong>
                  <span>JSON keeps every source and the safety record. Markdown is a readable diary. No key or secret is included.</span>
                </div>
                <div className="setting-row__control">
                  <div className="cluster">
                    <button className="btn btn--secondary" type="button" onClick={exportJson}>
                      Export JSON
                    </button>
                    <button className="btn btn--secondary" type="button" onClick={exportMarkdown}>
                      Export Markdown
                    </button>
                  </div>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Delete everything</strong>
                  <span>Removes this journal and its drafts from this browser. Browser backups may still exist.</span>
                </div>
                <div className="setting-row__control">
                  <input
                    className="input"
                    value={deleteText}
                    onChange={(event) => setDeleteText(event.target.value)}
                    placeholder="Type DELETE to confirm"
                    aria-label="Type DELETE to confirm"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <div className="cluster" style={{ marginTop: 10 }}>
                    <button
                      className="btn btn--clay"
                      type="button"
                      onClick={removeEverything}
                      disabled={deleteText !== "DELETE" || sample}
                    >
                      Delete everything
                    </button>
                    <button className="btn btn--secondary" type="button" onClick={exportJson} disabled={sample}>
                      Export a copy first
                    </button>
                  </div>
                  {sample ? <span className="field__help">Deleting is disabled in sample mode.</span> : null}
                </div>
              </div>
            </section>

            <section className="settings-section" id="plan">
              <div className="settings-section__head">
                <h2>Plan</h2>
                <p>Trial, grace and demo billing, in plain words.</p>
              </div>
              <div className="banner">
                <div className="banner__content">
                  <span className="banner__title">
                    {access.status === "trial"
                      ? `Trial · ${access.trialDaysLeft} day${access.trialDaysLeft === 1 ? "" : "s"} left.`
                      : access.status === "subscribed"
                        ? access.label
                        : access.status === "free"
                          ? "Free journal."
                          : access.label}
                  </span>
                  <span className="banner__body">
                    {access.status === "trial"
                      ? "No card. After the trial, writing, the calendar, history and export stay free. The rate comparison and seven-day tests are the paid part."
                      : access.status === "subscribed"
                        ? "Demo billing. No card was collected and no payment was taken."
                        : "Writing, the calendar, history and export stay free. The rate comparison and seven-day tests are the paid part."}
                  </span>
                </div>
              </div>
              {data.subscription ? (
                <div className="setting-row">
                  <div className="setting-row__copy">
                    <strong>{data.subscription.plan === "monthly" ? "Monthly demo" : "Annual demo"}</strong>
                    <span>
                      Started {formatShortDate(data.subscription.start.slice(0, 10))} · runs to{" "}
                      {formatShortDate(data.subscription.end.slice(0, 10))}.
                    </span>
                  </div>
                  <div className="setting-row__control">
                    <div className="cluster">
                      <span className="chip chip--moss">Active · demo</span>
                      <button
                        className="btn btn--secondary btn--sm"
                        type="button"
                        onClick={() => {
                          setSubscription(null);
                          logEvent("info", "subscription.cancelled.demo");
                        }}
                      >
                        Cancel demo
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Monthly</strong>
                  <span>{price(MONTHLY_CENTS)} a month. Cancel in Settings while this is a demo.</span>
                </div>
                <div className="setting-row__control">
                  <a className="btn btn--secondary" href={`#${sample ? "/sample" : ""}/plans`}>
                    See monthly
                  </a>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-row__copy">
                  <strong>Annual</strong>
                  <span>{price(YEARLY_CENTS)} a year. Save $34.88 against twelve monthly payments.</span>
                </div>
                <div className="setting-row__control">
                  <a className="btn btn--primary" href={`#${sample ? "/sample" : ""}/plans`}>
                    See annual
                  </a>
                </div>
              </div>
              <p className="mono faint">Demo billing. No card is collected and no payment is taken.</p>
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
