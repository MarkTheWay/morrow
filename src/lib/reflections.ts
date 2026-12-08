import { addDays, daysBetween, formatLongDate, parseDateKey } from "./dates";
import { checkSafety } from "./safety";
import type { AppData, Entry } from "./types";

export function pages(data: AppData, today: string) {
  return data.entries.filter(e => e.date <= today && e.text.trim() && !e.safetySaved &&
    e.safetyTier === "none" && checkSafety(e.text).tier === "none").sort((a,b) => b.date.localeCompare(a.date));
}

export function memories(entries: Entry[], today: string) {
  return entries.filter(e => {
    const age = daysBetween(e.date, today);
    return [7,14,21,30,60,90].includes(age) || (age > 27 && e.date.slice(-2) === today.slice(-2));
  }).sort((a,b) => Number(b.date.slice(5) === today.slice(5)) - Number(a.date.slice(5) === today.slice(5))).slice(0,3);
}

export type Answer = { summary: string; sources: Entry[] };
export function insights(data: AppData, entries: Entry[]) {
  const byDate = new Map(entries.filter(e => e.savedAt).map(e => [e.date,e]));
  const groups = new Map<string, { label: string; days: Set<Entry> }>();
  for (const obs of data.observations) {
    const entry = byDate.get(obs.date);
    if (!entry || !data.moods?.[obs.date] || !entry.text.includes(obs.quote)) continue;
    const group = groups.get(obs.habit) ?? { label: obs.label, days: new Set<Entry>() };
    group.days.add(entry);
    groups.set(obs.habit, group);
  }
  return [...groups.values()].filter(g => g.days.size >= 2).map(g => {
    const days = [...g.days];
    const counts = new Map<string, number>();
    for (const e of days) {
      const m = data.moods![e.date];
      counts.set(m, (counts.get(m) ?? 0) + 1);
    }
    const [mood,n] = [...counts].sort((a,b) => b[1]-a[1])[0];
    return { summary: g.label + " · You recorded feeling " + mood.toLowerCase() + " on " + n + " of " + days.length + " days with this habit and a mood.", sources: days };
  });
}

export function ask(data: AppData, entries: Entry[], today: string, query: string): Answer[] {
  const q = query.trim().toLowerCase();
  const groups = new Map<string, { label: string; days: Set<Entry> }>();
  const valid = new Map(entries.filter(e => e.savedAt).map(e => [e.date,e]));
  const change = /chang|compar|last month/.test(q);
  if (change || /common|frequent|top habits/.test(q)) {
    for (const o of data.observations) {
      const e = valid.get(o.date);
      if (!e || !e.text.includes(o.quote) || (change ? e.date < addDays(today,-59) : o.polarity !== (q.includes("good") ? "good" : "bad"))) continue;
      const g = groups.get(o.habit) ?? { label:o.label, days:new Set<Entry>() };
      g.days.add(e);
      groups.set(o.habit,g);
    }
    const boundary = addDays(today,-29);
    const saved = [...valid.keys()];
    const recent = saved.filter(d => d >= boundary).length;
    const previous = saved.filter(d => d >= addDays(today,-59) && d < boundary).length;
    if (change && (!previous || !recent)) return [];
    return [...groups.values()].sort((a,b)=>b.days.size-a.days.size).flatMap(g => {
      const sources = [...g.days];
      const n = sources.filter(e=>e.date >= boundary).length;
      const before = sources.length-n;
      if (change && n * previous === before * recent) return [];
      return [{ summary:g.label + (change ? " · " + before + " of " + previous + " reading days in the previous 30, " + n + " of " + recent + " in the latest 30." : " · " + sources.length + " recorded day(s)."), sources }];
    }).slice(0,5);
  }
  const enjoyment = /enjoy|love|favorite/.test(q);
  const terms = q.match(/[a-z0-9]+/g)?.filter(w => !/^(what|when|where|did|was|last|mention|feeling|feel|myself|my|about|the|usually|have|how|often|do|on|for|and|that|with|most|show|from|time|days|entries)$/.test(w) && w.length > 2) ?? [];
  const hits = entries.flatMap(e => {
    const line = e.text.split(/(?<=[.!?])\s+|\n/).find(s => enjoyment
      ? /\bI (?:really |especially )?(?:love[ds]?|enjoy(?:ed)?)\b/i.test(s)
      : terms.length && terms.every(t => s.toLowerCase().includes(t.replace(/^(smok|walk|run|read)(?:e|ed|ing|ning)$/, "$1"))));
    return line ? [{entry:e,line}] : [];
  });
  if (!hits.length) return [];
  if (enjoyment) {
    const activities = new Map<string, Entry[]>();
    for (const {entry,line} of hits) {
      const activity = line.split(/\bI (?:really |especially )?(?:love[ds]?|enjoy(?:ed)?)\s+/i)[1]?.replace(/[.!?]+$/, "").trim().toLowerCase();
      if (!activity) continue;
      const sources = activities.get(activity) ?? [];
      sources.push(entry);
      activities.set(activity,sources);
    }
    return [...activities].sort((a,b)=>b[1].length-a[1].length).slice(0,5).map(([activity,sources])=>({
      summary:"You mentioned enjoying “" + activity + "” on " + sources.length + " day(s).", sources
    }));
  }
  if (/usually|often/.test(q)) {
    const counts = new Map<string,number>();
    for (const hit of hits) {
      const cue = hit.line.match(/after (?:lunch|dinner|breakfast|work)|before bed|morning|evening|night|afternoon/i)?.[0].toLowerCase()
        ?? parseDateKey(hit.entry.date).toLocaleDateString("en-US",{weekday:"long"});
      counts.set(cue,(counts.get(cue) ?? 0)+1);
    }
    return [{summary:"Matching days by time mentioned or weekday · " + [...counts].sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+" ("+v+")").join(", "), sources:hits.map(h=>h.entry)}];
  }
  return hits.slice(0, /\blast\b/.test(q) ? 1 : 5).map(h => ({
    summary:formatLongDate(h.entry.date)+" · “"+h.line+"”", sources:[h.entry],
  }));
}
