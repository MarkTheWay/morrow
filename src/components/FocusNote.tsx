import { Week } from "../components/Reflections";
import { formatLongDate } from "../lib/dates";
import type { FocusEvidence } from "../lib/focus";
import type { Focus } from "../lib/types";

function firstLetterUpper(value: string): string {
  return value ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : value;
}

function evidenceLine(focus: Focus, evidence: FocusEvidence): string {
  const { readingDays, oldHabitDays, quietDays } = evidence;
  if (readingDays === 0) {
    return "No reading day since you chose this. A day without a reading is silence, not a zero.";
  }
  if (readingDays === 1) {
    return oldHabitDays === 1
      ? `The reading named ${focus.label} on the only reading day since then.`
      : `The reading did not name ${focus.label} on the only reading day since then.`;
  }
  if (oldHabitDays === 0) {
    return `The reading did not name ${focus.label} on the ${readingDays} reading days since then.`;
  }
  if (oldHabitDays === readingDays) {
    return `The reading named ${focus.label} on all ${readingDays} reading days since then.`;
  }
  return `The reading named ${focus.label} on ${oldHabitDays} of the ${readingDays} reading days since then. It did not name it on ${quietDays} other day${quietDays === 1 ? "" : "s"}.`;
}

/**
 * The one better habit the person chose. It is a note, not a score: it shows
 * the days a reading exists and the days the old habit appeared in them.
 */
export function FocusNote({
  focus,
  evidence,
  onRelease,
  futureHref,
  todayUnsaved = false,
}: {
  focus: Focus;
  evidence: FocusEvidence;
  onRelease: () => void;
  futureHref?: string;
  /** True when the reading on Today is visible but not saved yet. */
  todayUnsaved?: boolean;
}) {
  return (
    <section className="focus-note" aria-labelledby="focus-note-title">
      <div className="focus-note__head">
        <span className="eyebrow">Your experiment</span>
        <button
          className="focus-note__release"
          type="button"
          onClick={onRelease}
          aria-label={`Let it go: ${focus.label}`}
        >
          Let it go
        </button>
      </div>
      <h2 className="focus-note__title" id="focus-note-title">
        <span className="sr-only">Your experiment: </span>
        {firstLetterUpper(focus.replacement)}
      </h2>
      <p className="focus-note__instead">
        Instead of <strong>{focus.label}</strong>. Chosen {formatLongDate(focus.startDate)}.
      </p>
      <Week focus={focus} finish={onRelease} />
      <p className="focus-note__from">
        A small experiment for that time. Change it or let it go whenever you want.
      </p>
      <p className="focus-note__evidence">{evidenceLine(focus, evidence)}</p>
      {todayUnsaved ? (
        <p className="focus-note__pending">
          The reading on this page is not saved yet. Save it to count today.
        </p>
      ) : null}
      <p className="focus-note__fine">
        Check-ins count toward your week. The habit summary uses saved readings. A day without a reading is silence, not a quiet day. A reading can miss a habit. One
        experiment at a time. Choosing another replaces this one. This note is your choice, not advice or a promise.
      </p>
      {futureHref ? (
        <a className="focus-note__link" href={futureHref}>
          View patterns
          <span aria-hidden="true"> →</span>
        </a>
      ) : null}
    </section>
  );
}
