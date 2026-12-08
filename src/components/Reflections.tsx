import { useState } from "react";
import { MOODS, type Focus } from "../lib/types";
import { addDays, daysBetween, formatLongDate } from "../lib/dates";
import { ask, insights, memories, pages, type Answer } from "../lib/reflections";
import { isSampleRoute } from "../lib/route";
import { useToday } from "../lib/useToday";
import { recordMood, updateWeek, useMorrow } from "../state/store";

function dayLink(day: string) {
  return (isSampleRoute() ? "#/sample" : "#") + "/today/" + day;
}

export function DailyExtras() {
  const { data } = useMorrow();
  const today = useToday();
  const mood = data.moods?.[today];
  const [open,setOpen] = useState(false);
  const past = open ? memories(pages(data,today), today) : [];
  return <div className="journal-extra">
    <label>How did you feel today?{" "}
      <select className="select" value={mood ?? ""} onChange={e=>recordMood(MOODS.find(m=>m===e.target.value) ?? null)}>
        <option value="">Optional · No mood</option>
        {MOODS.map(m=><option key={m}>{m}</option>)}
      </select>
    </label>
    <a className="link" href={(isSampleRoute() ? "#/sample" : "#") + "/history"}>Mood patterns &amp; journal questions</a>
    <details onToggle={e=>setOpen(e.currentTarget.open)}>
      <summary>On this day</summary>
      {open && !past.length && <p>No matching dates yet. Check back after a week of writing.</p>}
      {past.map(e=><article key={e.date}>
        <a href={dayLink(e.date)}>{daysBetween(e.date,today)} days ago, you wrote…</a>
        <p>“{e.text.slice(0,240)}{e.text.length>240 ? "…" : ""}”</p>
      </article>)}
    </details>
  </div>;
}

export function Week({focus,finish}:{focus:Focus;finish:()=>void}) {
  const today = useToday();
  const days = focus.completed ?? [];
  const checked = days.includes(today);
  const ended = today >= addDays(focus.startDate,7) || days.length === 7;
  return <div className="journal-extra">
    <strong>{days.length} of 7 days completed</strong>
    <progress aria-label="Experiment progress" value={days.length} max={7} />
    {!ended ? <button type="button" className="btn btn--secondary" onClick={()=>updateWeek("check")}>
      {checked ? "Undo today’s check-in" : "I tried it today"}
    </button> : <>
      <p>Did you enjoy this experiment?</p>
      <div className="cluster">{[true,false].map(v=><button key={String(v)} type="button" className="btn btn--secondary"
        aria-pressed={focus.enjoyed === v} onClick={()=>updateWeek(v)}>{v ? "Yes" : "Not really"}</button>)}</div>
      {focus.enjoyed !== undefined && <><p>Would you like to continue?</p>
        <div className="cluster"><button type="button" className="btn btn--primary" onClick={()=>updateWeek("again")}>Try another week</button>
        <button type="button" className="btn btn--secondary" onClick={finish}>Finish experiment</button></div></>}
    </>}
  </div>;
}

function Sources({answer}:{answer:Answer}) {
  const { data } = useMorrow();
  return <article><p>{answer.summary}</p>
    <details><summary>Source entries ({answer.sources.length})</summary>
      {answer.sources.map(e=><p key={e.date}><a href={dayLink(e.date)}>{formatLongDate(e.date)}{data.moods?.[e.date] ? " · " + data.moods[e.date] : ""}</a></p>)}
    </details>
  </article>;
}

const examples = ["What are my most common bad habits?", "When do I usually smoke?", "What activities do I enjoy most?", "What has changed over the last month?", "When did I last mention feeling proud of myself?"];

export function JournalQuestions() {
  const {data} = useMorrow();
  const today = useToday();
  const [enabled,enable] = useState(false);
  const [query,setQuery] = useState("");
  const [submitted,submit] = useState("");
  const [month,limit] = useState(true);
  const entries = pages(data,today);
  const links = insights(data,entries);
  const results = enabled && submitted ? ask(data,entries.filter(e=>!month || e.date >= addDays(today,-29)),today,submitted) : [];
  function clear() { setQuery(""); submit(""); }
  return <section className="journal-extra">
    <details><summary>Mood and habit connections</summary>
      <p>Only days with both a mood and a saved reading count. These patterns don’t establish cause.</p>
      {!links.length && <p>Record a mood on two days with the same habit to see a connection.</p>}
      {links.map((a,i)=><Sources key={i} answer={a}/>)}
    </details>
    <details onToggle={e=>{if(!e.currentTarget.open){clear();enable(false);limit(true);}}}>
      <summary>Talk to your journal</summary>
      <p>Search locally by keyword or try a question below. Questions stay in memory until you clear or close this panel. No network requests. Safety-flagged pages are excluded.</p>
      <label><input type="checkbox" checked={enabled} onChange={e=>{clear();enable(e.target.checked);}}/> Allow local search while this panel is open</label>
      {enabled && <>
        <label>Search period <select className="select" value={month?"month":"all"} onChange={e=>{limit(e.target.value==="month");submit("");}}>
          <option value="month">Last 30 days</option><option value="all">All entries</option>
        </select></label>
        {examples.map(q=><button type="button" className="link" key={q} onClick={()=>{setQuery(q);submit(q);}}>{q}</button>)}
        <form onSubmit={e=>{e.preventDefault();submit(query.trim());}}>
          <input className="input" aria-label="Journal question" autoComplete="off" value={query} maxLength={200} onChange={e=>{setQuery(e.target.value);submit("");}}/>
          <div className="cluster"><button className="btn btn--primary" disabled={!query.trim()}>Ask</button>
          <button type="button" className="btn btn--secondary" onClick={clear}>Clear</button></div>
        </form>
        <div aria-live="polite">{submitted && (/chang|compar|last month/i.test(submitted) && month
          ? <p>Choose All entries to compare the last two 30-day periods.</p>
          : results.length ? results.map((a,i)=><Sources key={i} answer={a}/>) : <p>No matching evidence. Try a keyword or a wider period.</p>)}</div>
      </>}
    </details>
  </section>;
}
