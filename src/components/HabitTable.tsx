import type { Focus, Proposal } from "../lib/types";

/**
 * A habit's exact sentence, with the matched words marked. Text only, never
 * HTML. The match is always a literal part of the quote.
 */
export function HabitQuote({ proposal }: { proposal: Proposal }) {
  const index = proposal.quote.indexOf(proposal.match);
  if (index < 0) return <p className="habit-row__quote">&ldquo;{proposal.quote}&rdquo;</p>;
  return (
    <p className="habit-row__quote">
      &ldquo;{proposal.quote.slice(0, index)}
      <mark className={`mark mark--${proposal.polarity}`}>{proposal.match}</mark>
      {proposal.quote.slice(index + proposal.match.length)}&rdquo;
    </p>
  );
}

function Lane({
  label,
  items,
  dropped,
  onToggle,
  editable,
  note,
  focus,
  onWork,
  onRelease,
}: {
  label: "Good" | "Bad";
  items: Proposal[];
  dropped: Set<string>;
  onToggle: (id: string) => void;
  editable: boolean;
  note?: string;
  focus: Focus | null;
  onWork?: (proposal: Proposal) => void;
  onRelease?: (proposal: Proposal) => void;
}) {
  const tone = label === "Good" ? "good" : "bad";
  const live = items.filter((item) => !dropped.has(item.id)).length;
  return (
    <div className={`habit-lane habit-lane--${tone}`}>
      <div className="habit-lane__head">
        <h3 className="habit-lane__title">{label}</h3>
        <span className="habit-lane__count mono faint">
          {live} of {items.length}
        </span>
      </div>
      {items.length ? (
        <ul className="habit-rows">
          {items.map((proposal) => {
            const isDropped = dropped.has(proposal.id);
            const isFocus = focus?.habit === proposal.habit;
            const idea = isFocus && focus ? focus.replacement : proposal.replacement;
            const canChoose = editable && Boolean(onWork) && Boolean(onRelease);
            return (
              <li className={`habit-row${isDropped ? " is-dropped" : ""}`} key={proposal.id}>
                <div className="habit-row__main">
                  <span className="habit-row__dot" aria-hidden="true" />
                  <div className="habit-row__body">
                    <div className="habit-row__name">
                      <strong>{proposal.label}</strong>
                      {proposal.unit.trim().toLowerCase() !== proposal.label.trim().toLowerCase() ? (
                        <span className="habit-row__unit mono">{proposal.unit}</span>
                      ) : null}
                    </div>
                    <HabitQuote proposal={proposal} />
                    {proposal.polarity === "bad" && idea ? (
                      <>
                        <p className="habit-row__idea">
                          <span className="habit-row__idea-label">
                            {isFocus ? "Your chosen experiment" : "One thing you could try"}
                          </span>
                          <span className="habit-row__idea-text">{idea}</span>
                          <span className="habit-row__idea-note">
                            {isFocus
                              ? "A small experiment you chose. Change it or let it go whenever you want."
                              : "Optional. Choose it only if it fits you."}
                          </span>
                        </p>
                        {canChoose ? (
                          isFocus ? (
                            <button
                              className="habit-row__work habit-row__work--chosen"
                              type="button"
                              id={`habit-work-${proposal.id}`}
                              onClick={() => onRelease?.(proposal)}
                              aria-label={`Let it go: ${proposal.label}`}
                            >
                              Let it go
                            </button>
                          ) : (
                            <button
                              className="habit-row__work"
                              type="button"
                              id={`habit-work-${proposal.id}`}
                              onClick={() => onWork?.(proposal)}
                              aria-label={
                                focus
                                  ? `Replace experiment: ${proposal.label}`
                                  : `Work on this: ${proposal.label}`
                              }
                            >
                              {focus ? "Replace experiment" : "Work on this"}
                            </button>
                          )
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
                {editable ? (
                  <button
                    className="habit-row__drop"
                    type="button"
                    aria-pressed={isDropped}
                    aria-label={isDropped ? `Undo ${proposal.label}` : `Not this: ${proposal.label}`}
                    onClick={() => onToggle(proposal.id)}
                  >
                    {isDropped ? "Undo" : "Not this"}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="habit-lane__empty">Nothing in this lane.</p>
      )}
      {note && items.length ? <p className="habit-lane__note">{note}</p> : null}
    </div>
  );
}

/**
 * The Good and Bad table. It is a list, not a score: every row keeps the
 * sentence that produced it and can be dropped from the reading.
 */
export function HabitTable({
  proposals,
  dropped,
  onToggle,
  editable = true,
  focus = null,
  onWork,
  onRelease,
}: {
  proposals: Proposal[];
  dropped: Set<string>;
  onToggle: (id: string) => void;
  editable?: boolean;
  focus?: Focus | null;
  onWork?: (proposal: Proposal) => void;
  onRelease?: (proposal: Proposal) => void;
}) {
  return (
    <section className="habit-table" aria-label="The habits this day held">
      <Lane
        label="Good"
        items={proposals.filter((proposal) => proposal.polarity === "good")}
        dropped={dropped}
        onToggle={onToggle}
        editable={editable}
        focus={focus}
        onWork={onWork}
        onRelease={onRelease}
      />
      <Lane
        label="Bad"
        items={proposals.filter((proposal) => proposal.polarity === "bad")}
        dropped={dropped}
        onToggle={onToggle}
        editable={editable}
        focus={focus}
        onWork={onWork}
        onRelease={onRelease}
        note={
          proposals.some((proposal) => proposal.polarity === "bad" && proposal.replacement)
            ? "One small experiment may fit this moment. It is your choice, and it makes no promise about what will happen."
            : "No fitting experiment here. Morrow will not force one."
        }
      />
    </section>
  );
}
