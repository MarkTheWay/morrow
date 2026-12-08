import type { DomainId } from "../lib/types";
import type { DomainView } from "../lib/domains";

const CENTER = 50;
const RADIUS = 33;
const LABEL_RADIUS = 40.5;
const RINGS = [0.25, 0.5, 0.75, 1];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const DIRECTION_WORD: Record<DomainView["direction"], string> = {
  lifting: "lifting",
  holding: "holding",
  slipping: "slipping",
  quiet: "quiet",
};

/**
 * The two shapes show days with a good habit and days with any habit.
 */
export function DomainField({
  domains,
  selected,
  onSelect,
}: {
  domains: DomainView[];
  selected: DomainId;
  onSelect: (id: DomainId) => void;
}) {
  const points = domains.map((domain, index) => {
    const angle = ((-90 + (360 / domains.length) * index) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const current = domain.goodShare ?? 0;
    const potential = domain.activeShare ?? 0;
    return {
      ...domain,
      axisX: CENTER + RADIUS * cos,
      axisY: CENTER + RADIUS * sin,
      currentX: CENTER + RADIUS * current * cos,
      currentY: CENTER + RADIUS * current * sin,
      potentialX: CENTER + RADIUS * potential * cos,
      potentialY: CENTER + RADIUS * potential * sin,
      labelX: clamp(CENTER + LABEL_RADIUS * cos, 9.5, 90.5),
      labelY: clamp(CENTER + LABEL_RADIUS * sin, 8, 92),
    };
  });

  const polygon = (xKey: "currentX" | "potentialX", yKey: "currentY" | "potentialY") =>
    points.map((point) => `${point[xKey]},${point[yKey]}`).join(" ");

  const hasShape = points.some((point) => point.goodShare !== null);
  const readingDays = domains[0]?.readingDays ?? 0;
  const caption = hasShape
    ? "The rings are quarters of the days you saved a reading for."
    : readingDays >= 3
      ? "No habit has landed in a part of life yet. The radar waits for a sentence."
      : readingDays
        ? "Three reading days draw the shape. One day is a lens, not a direction."
        : "A saved reading draws the first axis.";

  return (
    <div className="domain-field">
      <div className="domain-field__stage">
        <svg className="domain-field__radar" viewBox="0 0 100 100" aria-hidden="true">
          {RINGS.map((ring) => (
            <circle key={ring} className="radar-ring" cx={CENTER} cy={CENTER} r={RADIUS * ring} />
          ))}

          {points.map((point) => (
            <line
              key={point.id}
              className={`radar-axis${selected === point.id ? " is-selected" : ""}`}
              x1={CENTER}
              y1={CENTER}
              x2={point.axisX}
              y2={point.axisY}
            />
          ))}

          {hasShape ? (
            <>
              <polygon className="radar-potential" points={polygon("potentialX", "potentialY")} />
              <polygon className="radar-current" points={polygon("currentX", "currentY")} />

              {points.map((point) =>
                point.activeShare === null ? null : (
                  <circle
                    key={`${point.id}-potential`}
                    className="radar-vertex radar-vertex--potential"
                    cx={point.potentialX}
                    cy={point.potentialY}
                    r={0.9}
                  />
                ),
              )}
              {points.map((point) =>
                point.goodShare === null ? null : (
                  <circle
                    key={`${point.id}-current`}
                    className="radar-vertex radar-vertex--current"
                    cx={point.currentX}
                    cy={point.currentY}
                    r={1.25}
                  />
                ),
              )}
            </>
          ) : null}

          <circle className="radar-center" cx={CENTER} cy={CENTER} r={1.6} />
        </svg>

        {points.map((point) => (
          <button
            key={point.id}
            className={`domain-node${selected === point.id ? " is-selected" : ""}`}
            style={{ left: `${point.labelX}%`, top: `${point.labelY}%` }}
            type="button"
            aria-pressed={selected === point.id}
            aria-label={`${point.short}${point.short !== point.label ? ` (${point.label})` : ""}: ${
              DIRECTION_WORD[point.direction]
            }. ${
              point.goodShare === null
                ? "Shape waiting for three reading days."
                : `Good habits on ${point.goodDays} of ${point.readingDays} reading days. Any habit on ${point.activeDays} of ${point.readingDays}.`
            } ${point.directionCopy}`}
            onClick={() => onSelect(point.id)}
          >
            <span className="domain-node__label">{point.short}</span>
          </button>
        ))}
      </div>

      <div className="domain-field__legend" aria-label="What the shapes mean">
        <span>
          <i className="domain-key domain-key--current" /> Good habits
        </span>
        <span>
          <i className="domain-key domain-key--potential" /> Any habit
        </span>
        <span>
          <i className="domain-key domain-key--quiet" /> Quiet
        </span>
      </div>

      <p className="domain-field__caption">{caption}</p>
      <p className="domain-field__note">
        The outline counts days with any habit in each area. The fill counts days with at least one Good habit.
      </p>
    </div>
  );
}
