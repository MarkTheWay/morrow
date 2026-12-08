type Variant = "today" | "reading" | "history" | "calendar";

const DAYS = [
  [30, 1, 2, 3, 4, 5, 6],
  [7, 8, 9, 10, 11, 12, 13],
  [14, 15, 16, 17, 18, 19, 20],
  [21, 22, 23, 24, 25, 26, 27],
  [28, 29, 30, 31, 1, 2, 3],
];

function LaneRow({ label, count }: { label: string; count: string }) {
  return (
    <div className="mini-horizon">
      <span>{label}</span>
      <span>{count}</span>
    </div>
  );
}

export function AppPreview({ variant }: { variant: Variant }) {
  return (
    <div className={`phone phone--${variant}`} aria-hidden="true">
      <span className="phone__notch" />
      <div className="phone__screen">
        <div className="mini-top">
          <span className="mini-logo">MORROW</span>
          <span className="mini-time">9:41</span>
        </div>

        {variant === "today" ? (
          <>
            <span className="mini-eyebrow">Thursday · 10 December</span>
            <h4 className="mini-title">
              Where did
              <br />
              the hours go?
            </h4>
            <div className="mini-sheet">
              <p>
                Walked for 30 minutes before the light came up. Read for 20 minutes in bed. Didn&apos;t drink. Up at
                six, before the alarm.
              </p>
            </div>
            <div className="mini-chips">
              <span>Day 4</span>
              <span>23 words</span>
            </div>
            <div className="mini-primary">Read the day</div>
          </>
        ) : null}

        {variant === "reading" ? (
          <>
            <span className="mini-eyebrow">Good 2 · Bad 1 · not saved</span>
            <h4 className="mini-title">
              What the
              <br />
              day held.
            </h4>
            <div className="mini-quote">
              <span>“Walked for 30 minutes before the light came up.”</span>
              <b className="is-good">Good</b>
            </div>
            <div className="mini-quote">
              <span>“Read for 20 minutes in bed.”</span>
              <b className="is-good">Good</b>
            </div>
            <div className="mini-quote">
              <span>“Scrolled until midnight.”</span>
              <b>Bad</b>
            </div>
            <div className="mini-primary">Save the reading</div>
          </>
        ) : null}

        {variant === "history" ? (
          <>
            <span className="mini-eyebrow">14 reading days</span>
            <h4 className="mini-title">History.</h4>
            <p className="mini-body">Every habit, counted against the days with a reading.</p>
            <div className="mini-lanes">
              <div className="mini-lane">
                <span className="mini-lane__label">Good</span>
                <LaneRow label="Morning walk" count="11 / 14" />
                <LaneRow label="Reading" count="8 / 14" />
                <LaneRow label="No alcohol" count="8 / 14" />
              </div>
              <div className="mini-lane">
                <span className="mini-lane__label mini-lane__label--bad">Bad</span>
                <LaneRow label="Scrolling" count="6 / 14" />
                <LaneRow label="Late night" count="4 / 14" />
              </div>
            </div>
            <div className="mini-primary">View patterns</div>
          </>
        ) : null}

        {variant === "calendar" ? (
          <>
            <span className="mini-eyebrow">The days you wrote</span>
            <h4 className="mini-title">December 2026.</h4>
            <p className="mini-body">14 days written · 7 gaps. A gap is silence, not failure.</p>
            <div className="mini-cal">
              <div className="mini-cal__days">
                {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                  <span key={`${day}-${index}`}>{day}</span>
                ))}
              </div>
              {DAYS.map((week, weekIndex) => (
                <div className="mini-cal__week" key={weekIndex}>
                  {week.map((day, dayIndex) => (
                    <i
                      key={`${weekIndex}-${dayIndex}`}
                      className={
                        weekIndex === 1 && dayIndex === 3
                          ? "is-today"
                          : (weekIndex + dayIndex) % 3 === 0
                            ? "is-written"
                            : ""
                      }
                    >
                      {day}
                    </i>
                  ))}
                </div>
              ))}
            </div>
            <div className="mini-primary">Open the full day</div>
          </>
        ) : null}

        <div className="mini-tabs">
          <span>Today</span>
          <span>Patterns</span>
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
