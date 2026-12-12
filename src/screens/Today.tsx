import { DailyExtras } from "../components/Reflections";
import { useEffect, useMemo, useRef, useState } from "react";
import { Shell } from "../components/Shell";
import { Banner } from "../components/common";
import { Bracket } from "../components/Bracket";
import { FocusNote } from "../components/FocusNote";
import { HabitTable } from "../components/HabitTable";
import { Icon } from "../components/Icon";
import { VoiceRecorder } from "../components/VoiceRecorder";
import { clearDraft, loadDraft, saveDraft } from "../lib/storage";
import { formatLongDate } from "../lib/dates";
import { promptFor } from "../lib/prompts";
import { isSampleRoute, navigate } from "../lib/route";
import { dayNumber, useToday } from "../lib/useToday";
import { AI_CHAR_CAP, aiFailureMessage, readWithAi, type KnownHabit, type RecentEntry } from "../lib/ai";
import { getFocusEvidence } from "../lib/focus";
import { offerIdeas } from "../lib/ideas";
import { readLocally } from "../lib/reader";
import { checkSafety } from "../lib/safety";
import { joinTranscript } from "../lib/transcribe";
import { logEvent } from "../lib/log";
import { dismissMidnightNotice, releaseFocus, saveEntry, saveReading, setFocus, useMorrow } from "../state/store";
import type { Entry, Observation, Proposal } from "../lib/types";

type Phase = "write" | "reading" | "ready";
type Reader = "pattern" | "ai" | "ai-fallback";

function words(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function clockTime(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function proposalFrom(observation: Observation): Proposal {
  return {
    id: observation.id,
    habit: observation.habit,
    label: observation.label,
    polarity: observation.polarity,
    quote: observation.quote,
    match: observation.match,
    sentenceIndex: observation.sentenceIndex,
    note: "",
    source: observation.source,
    domains: observation.domains,
    unit: observation.unit,
    replacement: observation.replacement ?? "",
  };
}

function ClosedDay({
  date,
  today,
  entry,
  observations,
  base,
}: {
  date: string;
  today: string;
  entry: Entry;
  observations: Observation[];
  base: string;
}) {
  const mood = useMorrow().data.moods?.[date];
  const good = observations.filter((o) => o.polarity === "good");
  const bad = observations.filter((o) => o.polarity === "bad");
  const isToday = date === today;

  return (
    <div className="page">
      <header className="day-head">
        <span className="eyebrow">{formatLongDate(date)} · closed</span>
        <h1 className="page-title">{isToday ? "This page is closed." : "A closed day."}</h1>
        <p className="lede">
          {entry.safetySaved
            ? "You saved this page without analysis. The words are here, and support is one tap away."
            : entry.sealedBy === "midnight"
              ? "Midnight closed this page. It keeps the words and the reading it had."
              : "The clock closed this page. It keeps the words and the reading it had."}{" "}
          A closed page cannot be edited.
        </p>
      </header>

      <article className="closed-day" aria-label="The closed page">
        {mood && <p className="eyebrow">Mood · {mood}</p>}
        <p className="closed-day__text">{entry.text}</p>
        <p className="closed-day__meta mono">
          {entry.sealedBy === "midnight" ? "Closed at midnight" : `Closed at ${clockTime(entry.sealedAt)}`} ·{" "}
          {observations.length} habit{observations.length === 1 ? "" : "s"}
        </p>
      </article>

      {observations.length ? (
        <section className="closed-habits" aria-label="What the day held">
          {[
            { label: "Good", items: good, tone: "good" as const },
            { label: "Bad", items: bad, tone: "bad" as const },
          ].map((lane) => (
            <div className={`closed-lane closed-lane--${lane.tone}`} key={lane.label}>
              <h2 className="lane-label">{lane.label}</h2>
              {lane.items.length ? (
                lane.items.map((obs) => (
                  <div className="closed-habit" key={obs.id}>
                    <strong>{obs.label}</strong>
                    <span className="closed-habit__quote">&ldquo;{obs.quote}&rdquo;</span>
                  </div>
                ))
              ) : (
                <p className="closed-lane__empty mono">Nothing in this lane.</p>
              )}
            </div>
          ))}
        </section>
      ) : (
        <Banner tone="quiet" title="The day closed without a reading.">
          The writing is still a written day. A day without a reading is silence in the history, not a zero.
        </Banner>
      )}

      <div className="cluster closed-actions">
        <a className="btn btn--primary" href={`${base}/receipt/${date}`}>
          Open the receipt
        </a>
        <a className="btn btn--secondary" href={`${base}/patterns`}>
          Patterns
        </a>
        {entry.safetySaved ? (
          <a className="btn btn--ghost" href={`${base}/safety?mode=high&date=${date}`}>
            Support
          </a>
        ) : (
          <a className="btn btn--ghost" href={`${base}/calendar`}>
            Calendar
          </a>
        )}
      </div>
    </div>
  );
}

export function Today({ date }: { date: string }) {
  const { data, storageError, closedAtMidnight } = useMorrow();
  const today = useToday();
  const sample = isSampleRoute();
  const base = sample ? "#/sample" : "#";
  const entry = data.entries.find((e) => e.date === date);
  const sealed = Boolean(entry?.sealedAt);
  const isToday = date === today;
  const isFuture = date > today;
  const entryId = entry?.id ?? "";
  const savedAt = entry?.savedAt ?? null;
  const focus = data.focus;

  const savedObservations = useMemo(
    () => data.observations.filter((observation) => observation.entryId === entryId),
    [data.observations, entryId],
  );

  const draft = useMemo(() => (sample ? null : loadDraft()), [date, sample]);
  const initialDraft = draft && draft.date === date ? draft : null;
  const initialText =
    initialDraft && (initialDraft.text.trim() || !entry) ? initialDraft.text : entry?.text ?? "";
  const [text, setText] = useState(initialText);
  const [draftRestored] = useState(Boolean(initialDraft?.text.trim() && initialDraft.text !== (entry?.text ?? "")));
  const lastSaved = useRef(entry?.text ?? "");

  const initialProposals = savedAt ? savedObservations.map(proposalFrom) : [];
  const [phase, setPhase] = useState<Phase>(savedAt ? "ready" : "write");
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [dropped, setDropped] = useState<Set<string>>(() => new Set());
  const [readingSaved, setReadingSaved] = useState(Boolean(savedAt));
  const [reader, setReader] = useState<Reader>(() =>
    savedObservations.some((observation) => observation.source === "ai") ? "ai" : "pattern",
  );
  const [notice, setNotice] = useState("");
  const [aiFailed, setAiFailed] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [focusStatus, setFocusStatus] = useState("");
  const runId = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const voiceButtonRef = useRef<HTMLButtonElement | null>(null);

  const safety = useMemo(() => checkSafety(text), [text]);
  const focusEvidence = useMemo(
    () => (focus ? getFocusEvidence(data, focus, today) : null),
    [data, focus, today],
  );
  // The reader never invents a habit. The idea is one optional alternative
  // for the same time, chosen from the app's short safe set.
  const offered = useMemo(() => offerIdeas(proposals), [proposals]);

  useEffect(() => {
    if (sealed) return;
    setText(initialText);
  }, [entry?.text, initialText, sealed]);

  // The draft is the crash-safe copy; the journal is written on a short delay.
  useEffect(() => {
    if (sample || !isToday || sealed) return;
    saveDraft({ date, text, updatedAt: new Date().toISOString() });
    if (!text.trim() && !entry && draft?.date === date) clearDraft();
  }, [sample, text, date, isToday, sealed, entry, draft?.date]);

  useEffect(() => {
    if (!isToday || sealed) return;
    if (text === lastSaved.current) return;
    const timer = window.setTimeout(() => {
      if (text.trim() || entry) saveEntry({ date, text });
      lastSaved.current = text;
    }, 800);
    return () => window.clearTimeout(timer);
  }, [text, date, isToday, sealed, entry]);

  // A saved reading returns when the page is reopened. The guard keeps a new
  // read from being overwritten by the previous save while the words are
  // unchanged.
  const appliedSavedAt = useRef<string | null>(savedAt);
  useEffect(() => {
    if (!savedAt || savedAt === appliedSavedAt.current) return;
    appliedSavedAt.current = savedAt;
    setProposals(savedObservations.map(proposalFrom));
    setDropped(new Set());
    setReader(savedObservations.some((observation) => observation.source === "ai") ? "ai" : "pattern");
    setReadingSaved(true);
    setPhase("ready");
  }, [savedAt, savedObservations]);

  function beginRead() {
    const value = text.trim();
    if (!value || phase === "reading") return;
    const check = checkSafety(text);
    saveEntry({ date, text });
    lastSaved.current = text;
    if (!sample) saveDraft({ date, text, updatedAt: new Date().toISOString() });

    if (check.tier === "high") {
      navigate(`/safety?mode=high&date=${date}`);
      return;
    }

    const run = ++runId.current;
    const useAi = check.tier === "none" && text.length <= AI_CHAR_CAP;

    setProposals([]);
    setDropped(new Set());
    setReader("ai");
    setAiFailed(false);
    setNotice("");
    setReadingSaved(false);
    setPhase("reading");

    if (!useAi) {
      const local = readLocally(text);
      setProposals(local.proposals);
      setReader("ai-fallback");
      if (check.tier === "ambiguous") {
        setNotice("Safety comes first. This page was not sent to the AI reader; the on-device fallback read it here.");
      } else {
        setNotice(
          `This page is ${text.length.toLocaleString()} characters. The AI reader reads up to ${AI_CHAR_CAP.toLocaleString()}, so the on-device fallback read it here. Nothing was cut.`,
        );
      }
      setPhase("ready");
      return;
    }

    const known = new Map<string, KnownHabit>();
    for (const observation of data.observations) {
      if (!known.has(observation.habit)) {
        known.set(observation.habit, {
          key: observation.habit,
          label: observation.label,
          polarity: observation.polarity,
        });
      }
    }
    const recent: RecentEntry[] = data.entries
      .filter((item) => item.date < date && item.text.trim() && item.safetyTier === "none")
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 14)
      .map((item) => ({ date: item.date, text: item.text }));

    readWithAi({
      date,
      text,
      flagged: check.tier !== "none",
      known: [...known.values()],
      recent,
    })
      .then((next) => {
        if (run !== runId.current) return;
        setProposals(next);
        setDropped(new Set());
        setReader("ai");
        setAiFailed(false);
        setNotice(next.length ? "" : "The AI reader found no habit it could tie to one of your sentences today.");
      })
      .catch((error) => {
        if (run !== runId.current) return;
        const local = readLocally(text);
        setProposals(local.proposals);
        setReader("ai-fallback");
        setAiFailed(true);
        setNotice(aiFailureMessage(error));
        logEvent("warn", "ai.read.failed", error instanceof Error ? error.name : "unknown");
      })
      .finally(() => {
        if (run !== runId.current) return;
        setPhase("ready");
      });
  }

  function editPage() {
    runId.current += 1;
    setAiFailed(false);
    setNotice("");
    setReadingSaved(false);
    setPhase("write");
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  function insertVoice(spoken: string, mode: "append" | "replace") {
    setText((current) => (mode === "replace" ? spoken : joinTranscript(current, spoken)));
  }

  /**
   * Closing the panel returns focus where the person was: the composer after
   * words land, the microphone button after a cancel. An inline panel that
   * drops focus to the body would strand a keyboard user.
   */
  function closeVoice(returnTo: "mic" | "composer" = "mic") {
    setVoiceOpen(false);
    window.requestAnimationFrame(() => {
      if (returnTo === "composer") inputRef.current?.focus();
      else voiceButtonRef.current?.focus();
    });
  }

  function toggleDropped(id: string) {
    // A correction after a save is an unsaved change to the reading. The save
    // panel returns so the stored reading is only replaced on purpose.
    if (readingSaved) setReadingSaved(false);
    setDropped((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function chooseFocus(proposal: Proposal) {
    if (!proposal.replacement) return;
    const replaced = Boolean(focus) && focus?.habit !== proposal.habit;
    setFocus({
      habit: proposal.habit,
      label: proposal.label,
      replacement: proposal.replacement,
      startDate: today,
      createdAt: new Date().toISOString(),
      sample,
    });
    setFocusStatus(
      replaced
        ? `${proposal.label} is now your experiment. Your old experiment was let go.`
        : `${proposal.label} is now your experiment. The note is on this page.`,
    );
    // The same control stays in the same row and becomes Let it go, so the
    // keyboard does not fall back to the top of the page.
    window.requestAnimationFrame(() => {
      document.getElementById(`habit-work-${proposal.id}`)?.focus();
    });
  }

  function letGoFromRow(proposal: Proposal) {
    const label = focus?.label ?? "this experiment";
    releaseFocus();
    setFocusStatus(`You let ${label} go. You can choose another experiment.`);
    window.requestAnimationFrame(() => {
      document.getElementById(`habit-work-${proposal.id}`)?.focus();
    });
  }

  function letGoFromNote() {
    const label = focus?.label ?? "this experiment";
    releaseFocus();
    setFocusStatus(`You let ${label} go. You can choose another experiment.`);
    window.requestAnimationFrame(() => {
      if (phase === "write") inputRef.current?.focus();
      else document.getElementById("reading-title")?.focus();
    });
  }

  function save() {
    if (!text.trim()) return;
    runId.current += 1;
    setAiFailed(false);
    const kept = offered.filter((proposal) => !dropped.has(proposal.id));
    saveReading({ date, text, proposals: kept });
    setReadingSaved(true);
    setPhase("ready");
  }

  if (sealed && entry) {
    return (
      <Shell
        active="today"
        crumbs={`Today · ${formatLongDate(date)}`}
        actions={
          <a className="link link--quiet" href={`${base}/calendar`}>
            Calendar
          </a>
        }
      >
        <ClosedDay date={date} today={today} entry={entry} observations={savedObservations} base={base} />
      </Shell>
    );
  }

  if (!isToday) {
    return (
      <Shell
        active="today"
        crumbs={`Today · ${formatLongDate(date)}`}
        actions={
          <a className="link link--quiet" href={`${base}/calendar`}>
            Calendar
          </a>
        }
      >
        <div className="page">
          <div className="page-header">
            <span className="eyebrow">{formatLongDate(date)}</span>
            <h1 className="page-title">{isFuture ? "That day hasn't happened yet." : "Nothing written here."}</h1>
            <p className="lede">
              {isFuture
                ? "The page opens on its own day. Today is the only page you can write."
                : "A gap is not failure. Past days cannot be filled in; today is the only day you can write."}
            </p>
          </div>
          <div className="cluster">
            <a className="btn btn--primary" href={`${base}/today`}>
              Write today
            </a>
            <a className="btn btn--secondary" href={`${base}/calendar`}>
              Open the calendar
            </a>
          </div>
        </div>
      </Shell>
    );
  }

  const day = dayNumber(data.profile.onboardingCompletedAt, today);
  const count = words(text);
  const kept = offered.filter((proposal) => !dropped.has(proposal.id));
  const complete = readingSaved && phase === "ready";
  const readingStale =
    readingSaved && savedAt !== null && (entry?.updatedAt ?? "") > savedAt;
  const readerLabel =
    reader === "ai" ? "AI reader" : reader === "ai-fallback" ? "On-device fallback" : "On-device reading";

  return (
    <Shell
      active="today"
      crumbs="Today"
      actions={
        <a className="link link--quiet" href={`${base}/patterns`}>
          Patterns
        </a>
      }
    >
      <div className="page day-page today-page">
        <p className="sr-only" role="status">
          {focusStatus}
        </p>
        <header className="day-head today-head">
          <span className="eyebrow">
            {formatLongDate(today)} · Day {day}
          </span>
          <h1 className="page-title" id="today-title" tabIndex={-1}>
            {promptFor(today)}
          </h1>
          <p className="lede">
            This is your space to vent, tell the story, or name the small things that mattered. Morrow separates the habits
            it notices into Good and Bad, shows the words behind each one, and lets you decide what fits.
          </p>
        </header>

        {data.safety.futurePaused ? (
          <Banner
            tone="clay"
            title="Patterns are paused."
            actions={
              <a className="btn btn--secondary btn--sm" href={`${base}/safety`}>
                Open support
              </a>
            }
          >
            You can keep writing. Resume Patterns whenever you’re ready.
          </Banner>
        ) : null}
        {storageError ? (
          <Banner tone="clay" title="This browser could not save the change.">
            {storageError}
          </Banner>
        ) : null}
        {closedAtMidnight ? (
          <Banner
            tone="quiet"
            title="Yesterday closed at midnight."
            actions={
              <button className="link link--quiet" type="button" onClick={dismissMidnightNotice}>
                Got it
              </button>
            }
          >
            Your page for {formatLongDate(closedAtMidnight)} is sealed with its last saved words. A new day is open.
          </Banner>
        ) : null}
        {phase !== "reading" && <DailyExtras />}
        {draftRestored && phase === "write" ? (
          <Banner title="An unsaved draft was restored.">
            It was written {initialDraft ? new Date(initialDraft.updatedAt).toLocaleString() : "earlier"}. The page still
            belongs to today.
          </Banner>
        ) : null}

        {phase === "write" ? (
          <section className="composer" aria-label="Today's page">
            <label className="sr-only" htmlFor="entry-text">
              Today&apos;s entry
            </label>
            <textarea
              ref={inputRef}
              id="entry-text"
              className="composer__input"
              spellCheck={false}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  beginRead();
                }
              }}
              placeholder="What did you do today? Try a few details, like “I walked to work and scrolled through lunch.”"
            />
            {voiceOpen ? (
              <VoiceRecorder
                existingText={text}
                onInsert={insertVoice}
                onClose={closeVoice}
              />
            ) : null}
            <div className="composer__foot">
              <div className="composer__send">
                <button
                  ref={voiceButtonRef}
                  className="composer__voice"
                  type="button"
                  onClick={() => setVoiceOpen((open) => !open)}
                  aria-label={voiceOpen ? "Close the voice note" : "Record a voice note"}
                  aria-expanded={voiceOpen}
                  aria-controls="voice-note"
                  title="Record a voice note"
                >
                  <Icon name="mic" size={18} />
                </button>
                <span className="mono faint composer__count">
                  {count} word{count === 1 ? "" : "s"}
                </span>
                <button
                  className="composer__send-btn"
                  type="button"
                  onClick={beginRead}
                  disabled={!text.trim()}
                  aria-label="Read the day"
                >
                  <span className="composer__send-label">Read the day</span>
                  <span className="composer__send-icon" aria-hidden="true">
                    ↑
                  </span>
                </button>
              </div>
            </div>
            <p className="composer__hint mono faint">AI reader on · voice notes on · Ctrl/⌘ + Enter</p>
          </section>
        ) : (
          <article className="sent-page" aria-label="The page you sent">
            <div className="sent-page__head">
              <span className="eyebrow">Today&apos;s page</span>
              <button className="link link--quiet sent-page__edit" type="button" onClick={editPage}>
                Edit
              </button>
            </div>
            <p className="sent-page__text">{text}</p>
            <p className="sent-page__meta mono faint">
              {count} word{count === 1 ? "" : "s"} · {readerLabel}
            </p>
          </article>
        )}

        {phase === "reading" ? (
          <div className="reading-strip" role="status">
            <span className="reading-strip__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>The AI reader is reading your page.</span>
          </div>
        ) : null}

        {notice ? (
          <Banner
            tone="quiet"
            title="A note on this reading."
            actions={
              aiFailed ? (
                <button className="btn btn--secondary btn--sm" type="button" onClick={beginRead}>
                  Try the AI reader again
                </button>
              ) : undefined
            }
          >
            {notice}
          </Banner>
        ) : null}
        {phase === "ready" && safety.tier === "ambiguous" ? (
          <Banner
            tone="clay"
            title="Some of these words may be about a hard moment."
            actions={
              <a className="btn btn--secondary btn--sm" href={`${base}/safety?mode=ambiguous&date=${date}`}>
                See support options
              </a>
            }
          >
            The AI reader stays away from this page. You can save it with the on-device reading, or save it without
            one.
          </Banner>
        ) : null}

        {focus && focusEvidence && phase !== "reading" ? (
          <FocusNote
            focus={focus}
            evidence={focusEvidence}
            onRelease={letGoFromNote}
            futureHref={`${base}/patterns`}
            todayUnsaved={phase === "ready" && !readingSaved}
          />
        ) : null}

        {phase === "ready" ? (
          <section className="today-read" aria-label="The reading">
            <div className="today-read__head">
              <div>
                <span className="eyebrow">The reading</span>
                <h2 className="section-title" id="reading-title" tabIndex={-1}>
                  What Morrow noticed.
                </h2>
              </div>
              <div className="today-read__meta">
                <span className="mono faint">
                  {kept.length} habit{kept.length === 1 ? "" : "s"} kept
                </span>
                <a className="link link--quiet" href={`${base}/patterns`}>
                  View patterns
                </a>
              </div>
            </div>

            {readingStale ? (
              <Banner tone="quiet" title="The words changed after this reading.">
                The saved reading stays until you replace it. Press Read the day again to refresh the quotes.
              </Banner>
            ) : null}

            {proposals.length === 0 ? (
              <div className="reading-empty">
                <h3>Nothing to count today.</h3>
                <p>
                  Not every vent contains a habit to label. Your words are still worth keeping, and Morrow will not
                  invent a pattern that is not there.
                </p>
              </div>
            ) : (
              <HabitTable
                proposals={offered}
                dropped={dropped}
                onToggle={toggleDropped}
                focus={focus}
                onWork={chooseFocus}
                onRelease={letGoFromRow}
              />
            )}

            {dropped.size ? (
              <p className="reading-dropped" role="status">
                {dropped.size} habit{dropped.size === 1 ? "" : "s"} dropped from this reading. The words stay on the
                page.
              </p>
            ) : null}

            <div className={`today-save${complete ? " is-complete" : ""}`}>
              {complete ? (
                <>
                  <div className="today-save__copy">
                    <strong>Reading saved at {clockTime(savedAt)}.</strong>
                    <span>
                      This page stays open until midnight. You can edit the words and read it again, and the last saved
                      reading is replaced.
                    </span>
                  </div>
                  <div className="cluster today-save__actions">
                    <a className="btn btn--primary" href={`${base}/patterns`}>
                      View patterns
                    </a>
                    <button className="btn btn--secondary" type="button" onClick={editPage}>
                      Edit the page
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="today-save__copy">
                    <strong>Save this reading.</strong>
                    <span>
                      Saving marks the reading. The page stays open, and you can change it until midnight. The clock is
                      the only thing that closes a day.
                    </span>
                  </div>
                  <div className="cluster today-save__actions">
                    <button className="btn btn--primary" type="button" onClick={save} disabled={!text.trim()}>
                      {proposals.length ? "Save this reading" : "Save the day without habits"}
                    </button>
                    <button className="btn btn--ghost" type="button" onClick={editPage}>
                      Keep writing
                    </button>
                  </div>
                </>
              )}
            </div>

            {kept.length ? <Bracket proposals={kept} /> : null}
          </section>
        ) : null}
      </div>
    </Shell>
  );
}
