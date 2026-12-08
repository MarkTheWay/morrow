import type { SafetyTier } from "./types";

export const SAFETY_LIST_VERSION = "2026-12-03.1";

const HIGH: RegExp[] = [
  /\bi (?:really )?(?:want|wanted) to die\b/i,
  /\bi(?:'m| am) (?:going to|gonna|about to) (?:kill|end) (?:myself|my life)\b/i,
  /\bi (?:will|plan to|intend to) (?:kill|end) (?:myself|my life)\b/i,
  /\b(?:kill|end) myself\b/i,
  /\b(?:take|end) my (?:own )?life\b/i,
  /\bi (?:don'?t|do not) want to (?:live|be alive|wake up)\b/i,
  /\bno reason to live\b/i,
  /\bbetter off dead\b/i,
  /\bi(?:'m| am) suicidal\b/i,
  /\bi(?:'ve| have) been (?:cutting|hurting) myself\b/i,
  /\bi (?:took|swallowed) (?:too many|a handful of) (?:pills|tablets)\b/i,
  /\bi (?:want|wanted) to (?:hurt|harm) myself\b/i,
  /\b(?:he|she|they|my partner|my husband|my wife|my boyfriend|my girlfriend) (?:hit|hits|hurt|hurts|choked|threatens?|threatened) (?:me|to kill me)\b/i,
  /\bi(?:'m| am) (?:afraid|scared) (?:to go home|of (?:him|her|them))\b/i,
];

const AMBIGUOUS: RegExp[] = [
  /\bhopeless\b/i,
  /\bworthless\b/i,
  /\bcan'?t go on\b/i,
  /\bdon'?t want to be here\b/i,
  /\btired of living\b/i,
  /\bwish i (?:wasn'?t|weren'?t) here\b/i,
  /\bnothing matters\b/i,
  /\bnobody would notice\b/i,
  /\bfeel empty\b/i,
  /\bhate myself\b/i,
];

const NEGATION = /\b(?:not|never|wouldn'?t|don'?t|didn'?t|isn'?t|wasn'?t|cannot|can'?t)\b[^.!?]{0,40}$/i;
const THIRD_PERSON = /\b(?:he|she|they|his|her|their|my (?:friend|brother|sister|partner|husband|wife|boyfriend|girlfriend|mother|father|son|daughter|colleague|coworker))\b[^.!?]{0,50}$/i;

function insideQuote(text: string, index: number): boolean {
  const before = text.slice(0, index);
  const doubles = (before.match(/"/g) ?? []).length + (before.match(/“/g) ?? []).length;
  const closes = (before.match(/”/g) ?? []).length;
  return doubles > closes;
}

function suppressed(text: string, index: number, phrase: string): boolean {
  if (insideQuote(text, index)) return true;
  const before = text.slice(Math.max(0, index - 70), index);
  if (THIRD_PERSON.test(before)) return true;
  if (NEGATION.test(before) && !/^i (?:don'?t|do not) want to (?:live|be alive|wake up)/.test(phrase)) {
    return true;
  }
  return false;
}

export interface SafetyResult {
  tier: SafetyTier;
  matches: string[];
}

export function checkSafety(text: string): SafetyResult {
  const matches: string[] = [];
  let tier: SafetyTier = "none";
  for (const sentence of splitSentences(text)) {
    for (const re of HIGH) {
      const m = re.exec(sentence.text);
      if (m && !suppressed(sentence.text, m.index, m[0])) {
        matches.push(m[0]);
        tier = "high";
      }
    }
    if (tier !== "high") {
      for (const re of AMBIGUOUS) {
        const m = re.exec(sentence.text);
        if (m && !suppressed(sentence.text, m.index, m[0])) {
          matches.push(m[0]);
          tier = "ambiguous";
        }
      }
    }
  }
  return { tier, matches };
}

export interface Sentence {
  text: string;
  index: number;
  start: number;
  end: number;
}

export function splitSentences(text: string): Sentence[] {
  const raw: Sentence[] = [];
  const re = /[^.!?\n]+[.!?]*/g;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = re.exec(text)) !== null) {
    const piece = match[0];
    const trimmed = piece.trim();
    if (!trimmed) continue;
    const leading = piece.length - piece.trimStart().length;
    raw.push({
      text: trimmed,
      index,
      start: match.index + leading,
      end: match.index + leading + trimmed.length,
    });
    index += 1;
  }

  // A dot can live inside a word or a time ("8p.m", "1.5", "U.S"), and the
  // pattern above breaks there. Two pieces that touch had no space between
  // them, so they were one token, not two sentences. Join them back so a
  // quote like "gaming from 8p.m to 2 a.m" can match the day's words.
  const out: Sentence[] = [];
  for (const piece of raw) {
    const last = out[out.length - 1];
    if (last && last.end === piece.start) {
      last.text = text.slice(last.start, piece.end).trim();
      last.end = piece.end;
      continue;
    }
    out.push({ ...piece, index: out.length });
  }
  return out;
}

export interface Resource {
  country: "us" | "uk" | "au" | "ca" | "in" | "all";
  kind: "crisis" | "dv" | "emergency" | "directory";
  name: string;
  number: string;
  note: string;
}

export const RESOURCES: Resource[] = [
  { country: "us", kind: "crisis", name: "988 Suicide & Crisis Lifeline", number: "988", note: "Call or text. United States." },
  { country: "us", kind: "crisis", name: "Crisis Text Line", number: "Text HOME to 741741", note: "Text with a trained crisis counselor." },
  { country: "uk", kind: "crisis", name: "Samaritans", number: "116 123", note: "United Kingdom and Ireland. Free to call, 24/7." },
  { country: "au", kind: "crisis", name: "Lifeline", number: "13 11 14", note: "Australia. 24/7 crisis support." },
  { country: "ca", kind: "crisis", name: "Suicide Crisis Helpline", number: "988", note: "Canada. Call or text, 24/7." },
  { country: "in", kind: "crisis", name: "Kiran", number: "1800 599 0019", note: "India. Toll-free, 24/7." },
  { country: "in", kind: "crisis", name: "AASRA", number: "+91 98204 66726", note: "India. 24/7 listening." },
  { country: "us", kind: "dv", name: "National Domestic Violence Hotline", number: "1-800-799-7233", note: "United States. Call, text START to 88788, or chat." },
  { country: "uk", kind: "dv", name: "National Domestic Abuse Helpline", number: "0808 2000 247", note: "United Kingdom. Free, 24/7." },
  { country: "au", kind: "dv", name: "1800RESPECT", number: "1800 737 732", note: "Australia. Sexual assault and domestic violence support." },
  { country: "ca", kind: "dv", name: "Assaulted Women's Helpline", number: "1-866-863-0511", note: "Canada. 24/7." },
  { country: "in", kind: "dv", name: "Women Helpline", number: "181", note: "India. 24/7." },
  { country: "us", kind: "emergency", name: "Emergency", number: "911", note: "If you are in immediate danger." },
  { country: "uk", kind: "emergency", name: "Emergency", number: "999 or 112", note: "If you are in immediate danger." },
  { country: "au", kind: "emergency", name: "Emergency", number: "000", note: "If you are in immediate danger." },
  { country: "ca", kind: "emergency", name: "Emergency", number: "911", note: "If you are in immediate danger." },
  { country: "in", kind: "emergency", name: "Emergency", number: "112", note: "If you are in immediate danger." },
  { country: "all", kind: "directory", name: "Find a helpline", number: "findahelpline.com", note: "A directory for countries not listed above." },
];

export const COUNTRY_NAMES: Record<string, string> = {
  us: "United States",
  uk: "United Kingdom and Ireland",
  au: "Australia",
  ca: "Canada",
  in: "India",
  all: "Elsewhere",
};

export function resourcesFor(country: string): Resource[] {
  if (country === "all") {
    return RESOURCES.filter((r) => r.country === "all");
  }
  return RESOURCES.filter((r) => r.country === country || r.country === "all");
}
