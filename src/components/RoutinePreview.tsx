import { useId, useState } from "react";
import { SCENARIOS } from "../lib/scenarios";

function reflectionFor(replacement: string) {
  if (/\bfruit\b/i.test(replacement)) return "Could a piece of fruit give you the pause you like about a break?";
  if (/\bwalk\b/i.test(replacement)) return "What changes when you spend those minutes moving around?";
  if (/\b(song|music)\b/i.test(replacement)) return "How do you feel when the song ends, compared with your usual break?";
  if (/\bread\b/i.test(replacement)) return "What do you notice about your attention after a few pages?";
  return "What felt easier or harder when you tried the swap?";
}

function WeekStrip({ swaps }: { swaps: number }) {
  return (
    <div className="routine-strip" aria-hidden="true">
      {Array.from({ length: 7 }, (_, day) => (
        <span key={day} className={day < swaps ? "is-swap" : ""} />
      ))}
    </div>
  );
}

export function RoutinePreview({ habit, replacement, example = false }: { habit: string; replacement: string; example?: boolean }) {
  const [swaps, setSwaps] = useState(3);
  const id = useId();
  const scenario = SCENARIOS.find(item => item.polarity === "bad" && item.habits.test(habit));
  return (
    <section className="routine" aria-label="Compare two routines">
      <div className="routine-heading">
        <label htmlFor={id}>Swaps per week</label>
        <strong>{swaps} of 7</strong>
      </div>
      <input id={id} type="range" min="1" max="7" value={swaps}
        aria-valuetext={`${swaps} of 7 days`} onChange={event => setSwaps(Number(event.target.value))} />
      <p className="routine-context">Imagine one chance a day to make this choice.</p>
      <div className="routine-option">
        <span>Keep the routine</span>
        <strong>{habit} · 7 days</strong>
        <WeekStrip swaps={0} />
        {scenario && !example && <p className="routine-context">{scenario.possibility}</p>}
      </div>
      <div className="routine-option">
        <span>Try the swap</span>
        <strong>{replacement} · {swaps} {swaps === 1 ? "day" : "days"}</strong>
        <WeekStrip swaps={swaps} />
        {!example && <p className="routine-context">{reflectionFor(replacement)}</p>}
      </div>
      <p className="routine-result" aria-live="polite">
        Over four weeks, that’s <strong>{swaps * 4} chances</strong> to practice the new habit
        and {28 - swaps * 4} days with the old one.
      </p>
    </section>
  );
}

const examples = [
  { habit: "Smoking", quote: "I smoked after lunch.", replacement: "Eat a piece of fruit", scene: "After lunch, I take an apple outside and keep my usual break." },
  { habit: "Scrolling", quote: "I scrolled in bed until midnight.", replacement: "Read a few pages", scene: "I leave my phone on the dresser and open the book by my bed." },
  { habit: "Putting things off", quote: "I put off starting my project again.", replacement: "Write the first line", scene: "Before I open my inbox, I give the blank page five minutes." },
];

export function RoutineDemo() {
  const [example, setExample] = useState(examples[0]);
  return (
    <section className="routine-demo" id="about" aria-labelledby="demo-title">
      <div className="routine-story">
        <h2 id="demo-title">One moment.<br /><em>Two paths.</em></h2>
        <div className="routine-tabs" role="group" aria-label="Example habit">
          {examples.map(item => (
            <button key={item.habit} type="button" aria-pressed={item === example}
              onClick={() => setExample(item)}>{item.habit}</button>
          ))}
        </div>
        <div aria-live="polite">
          <span>Sample journal entry</span>
          <p>“{example.quote}”</p>
          <span>A different way to spend that moment</span>
          <p>“{example.scene}”</p>
        </div>
        <a className="vana-inline-link" href="#/sample/today">Explore a sample journal ↗</a>
      </div>
      <RoutinePreview habit={example.habit} replacement={example.replacement} example />
    </section>
  );
}
