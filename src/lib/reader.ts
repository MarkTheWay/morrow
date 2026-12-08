import { splitSentences } from "./safety";
import { domainsForHabit, unitForHabit } from "./domains";
import type { Polarity, Proposal, ReadingResult } from "./types";

interface Rule {
  key: string;
  label: string;
  polarity: Polarity;
  pattern: RegExp;
  skip?: RegExp;
}

/**
 * The on-device reader. It is deliberately narrow: it would rather miss a
 * habit than invent one, because every habit becomes a line in the ledger.
 * It never sends text anywhere.
 */
const RULES: Rule[] = [
  {
    key: "no_alcohol",
    label: "No alcohol",
    polarity: "good",
    pattern: /\b(?:didn'?t|did not|no|without)\s+(?:drink|drinks|alcohol)\b|\b(?:sober|alcohol[- ]free|stayed dry)\b/i,
  },
  {
    key: "morning_walk",
    label: "Morning walk",
    polarity: "good",
    pattern: /\b(?:walk(?:ed|ing|s)?|stroll(?:ed|ing)?|hike(?:d|ing)?)\b/i,
    skip: /\b(?:didn'?t|did not|skipped|missed|no)\s+(?:the\s+|my\s+)?walk\b/i,
  },
  {
    key: "exercise",
    label: "Exercise",
    polarity: "good",
    pattern: /\b(?:gym|workout|worked out|ran|running|jog(?:ged)?|cycl(?:ed|ing)|swam|swimming|yoga|weights|lifted)\b/i,
    skip: /\b(?:skipped|missed|didn'?t)\s+(?:the\s+)?(?:gym|workout|run)\b/i,
  },
  {
    key: "reading",
    label: "Reading",
    polarity: "good",
    pattern: /\b(?:read|reading|book|novel|pages?)\b/i,
    skip: /\b(?:didn'?t|did not|no)\s+(?:read|reading)\b/i,
  },
  {
    key: "cooking",
    label: "Cooking",
    polarity: "good",
    pattern: /\b(?:cooked|made (?:dinner|lunch|breakfast)|baked)\b/i,
  },
  {
    key: "meditation",
    label: "Meditation",
    polarity: "good",
    pattern: /\b(?:meditat(?:ed|ing|ion)|breathwork|prayed|praying)\b/i,
  },
  {
    key: "reaching_out",
    label: "Reaching out",
    polarity: "good",
    pattern: /\b(?:called|phoned|visited|texted|messaged)\b/i,
  },
  {
    key: "early_night",
    label: "Early night",
    polarity: "good",
    pattern: /\b(?:asleep by|in bed by|early night|slept (?:well|through))\b/i,
  },
  {
    key: "drinking",
    label: "Drinking",
    polarity: "bad",
    pattern: /\b(?:drank|drink(?:ing)?|beers?|wine|whisky|whiskey|vodka|cocktails?|gin|rum)\b/i,
    skip: /\b(?:didn'?t|did not|no|without)\s+(?:drink|drinks|alcohol)\b|\b(?:sober|alcohol[- ]free|stayed dry)\b/i,
  },
  {
    key: "smoking",
    label: "Smoking",
    polarity: "bad",
    pattern: /\b(?:smoke|smoked|smoking|cigarettes?|vape|vaped|vaping|nicotine)\b/i,
    skip: /\b(?:quit|stopped|avoided|no|without|didn['’]?t|did not|don['’]?t)\s+(?:a |any )?(?:smok\w*|cigarettes?|vap\w*|nicotine)\b|\b(?:smoke|nicotine)[- ]free\b/i,
  },
  {
    key: "scrolling",
    label: "Scrolling",
    polarity: "bad",
    pattern: /\b(?:scroll(?:ed|ing)?|doomscroll(?:ed|ing)?|instagram|tiktok|twitter|reddit)\b/i,
    skip: /\b(?:called|phoned)\b/i,
  },
  {
    key: "late_night",
    label: "Late night",
    polarity: "bad",
    pattern: /\b(?:stayed up|late night|1\s?am|2\s?am|3\s?am|midnight|slept badly|insomnia)\b/i,
  },
  {
    key: "skipped_movement",
    label: "Skipped movement",
    polarity: "bad",
    pattern: /\b(?:skipped|missed|didn'?t)\s+(?:the\s+)?(?:gym|workout|run|walk)\b/i,
  },
  {
    key: "procrastination",
    label: "Putting off",
    polarity: "bad",
    pattern: /\b(?:procrastinat(?:ed|ing|ion)|put (?:it|things) off|kept putting)\b/i,
  },
  {
    key: "working_late",
    label: "Working late",
    polarity: "bad",
    pattern: /\b(?:worked late|stayed late|late at (?:the )?(?:office|work))\b/i,
  },
];

const MAX_LOCAL_HABITS = 4;

function uid(index: number): string {
  return `local-${index}-${Date.now().toString(36)}`;
}

export function readLocally(text: string): ReadingResult {
  const sentences = splitSentences(text);
  const used = new Set<number>();
  const proposals: Proposal[] = [];

  for (const rule of RULES) {
    if (proposals.length >= MAX_LOCAL_HABITS) break;
    for (const sentence of sentences) {
      if (used.has(sentence.index)) continue;
      if (rule.skip?.test(sentence.text)) continue;
      const match = rule.pattern.exec(sentence.text);
      if (!match) continue;
      used.add(sentence.index);
      proposals.push({
        id: uid(sentence.index),
        habit: rule.key,
        label: rule.label,
        polarity: rule.polarity,
        quote: sentence.text,
        match: match[0],
        sentenceIndex: sentence.index,
        note: "",
        source: "pattern",
        domains: domainsForHabit(rule.key, rule.label),
        unit: unitForHabit(rule.key, rule.label),
        replacement: "",
      });
      break;
    }
  }

  proposals.sort((a, b) => a.sentenceIndex - b.sentenceIndex);
  return { proposals, reader: "pattern" };
}
