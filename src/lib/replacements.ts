import type { Observation } from "./types";

const activities = {
  fruit: ["Eat a piece of fruit", /\b(?:fruit|apple|banana|orange|berries)\b/i],
  walk: ["Take a short walk", /\b(?:walk\w*|stroll\w*|hiking)\b/i],
  music: ["Listen to a favorite song", /\b(?:music|songs?|playlist|guitar|piano)\b/i],
  read: ["Read a few pages of a book", /\b(?:read\w*|book|novel|chapter)\b/i],
  write: ["Write a few lines in your journal", /\b(?:journal\w*|writing|wrote)\b/i],
  move: ["Take a gentle stretch break", /\b(?:exercise|yoga|stretch\w*|workout)\b/i],
  connect: ["Send a friend a kind message", /\b(?:reaching out|called|texted|messaged)\b/i],
  draw: ["Sketch something nearby", /\b(?:draw\w*|sketch\w*|paint\w*)\b/i],
} as const;
type Activity = keyof typeof activities;

export function replacements(first: string, history: Observation[]) {
  const primary = first.includes("smoking break") ? activities.fruit[0] : first;
  const options: Activity[] = /fruit/i.test(primary) ? ["walk", "music", "read", "draw", "write", "move", "connect"]
    : /before bed|lights|phone aside|last round/i.test(primary) ? ["music", "write", "read", "draw", "move"]
    : /ask one question/i.test(primary) ? ["write", "walk", "music"]
    : /wish list/i.test(primary) ? ["walk", "connect", "read", "music", "draw"]
    : /first step|task|put away/i.test(primary) ? ["write", "move", "music", "walk"]
    : ["music", "walk", "read", "move", "write", "connect", "draw"];
  const ranked = options.filter(key => !activities[key][1].test(primary)).map(key => {
    const days = new Set<string>();
    for (const obs of history) {
      if (obs.polarity !== "good") continue;
      const name = (obs.habit + " " + obs.label).replaceAll("_", " ");
      if (activities[key][1].test(name)) days.add(obs.date);
    }
    return { text: activities[key][0] as string, familiar: days.size };
  });
  return [{ text: primary, familiar: 0 }, ...ranked.sort((a,b) => b.familiar - a.familiar).slice(0,2)];
}
