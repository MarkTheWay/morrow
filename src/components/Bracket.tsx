import type { Proposal } from "../lib/types";

function Side({
  label,
  items,
  tone,
}: {
  label: "Good" | "Bad";
  items: Proposal[];
  tone: "good" | "bad";
}) {
  return (
    <div className={`bracket__side bracket__side--${tone}`}>
      <span className="bracket__label">
        {label} <span className="mono">{items.length}</span>
      </span>
      <ul className="bracket__pills">
        {items.map((item) => (
          <li key={item.id}>
            <span className="bracket__pill">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The convergence bracket. A ready-made photograph, split into a violet Good
 * side and an ember Bad side, carries the two habits lists. The two halves share
 * one horizon: both pull, and neither is a verdict or a forecast.
 */
export function Bracket({ proposals }: { proposals: Proposal[] }) {
  const good = proposals.filter((proposal) => proposal.polarity === "good");
  const bad = proposals.filter((proposal) => proposal.polarity === "bad");
  const caption =
    good.length && bad.length
      ? `${good.length} good and ${bad.length} bad. Both pull. This is not a verdict, and it is not a forecast.`
      : good.length
        ? `${good.length} good and no bad. That is not a verdict, and it is not a forecast.`
        : bad.length
          ? `${bad.length} bad and no good. That is not a verdict, and it is not a forecast.`
          : "No habit was named. A day without a habit is still a written day.";
  return (
    <figure className="bracket">
      <div className="bracket__art">
        <img className="bracket__image" src="/images/morrow-horizon.jpg" alt="" />
        <span className="bracket__wash bracket__wash--good" aria-hidden="true" />
        <span className="bracket__wash bracket__wash--bad" aria-hidden="true" />
        <span className="bracket__seam" aria-hidden="true" />
        <Side label="Good" items={good} tone="good" />
        <Side label="Bad" items={bad} tone="bad" />
        <span className="bracket__credit">Photograph — Unsplash</span>
      </div>
      <figcaption className="bracket__caption">{caption}</figcaption>
    </figure>
  );
}
