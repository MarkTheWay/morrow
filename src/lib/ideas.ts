import type { Proposal } from "./types";

/**
 * An idea is not an extracted habit. It is one small, optional alternative
 * that fits the same time as the bad habit. The app keeps a short list of
 * optional reflection prompts, so no model can invent a habit or a medical claim.
 *
 * The quote under the idea stays in the person's words. The idea is marked
 * as an idea, never advice, and only the person can choose it.
 */
export const UNSAFE_IDEA =
  /\b(?:doctor|medicine|medication|therapy|therapist|diagnos\w*|detox|withdraw\w*|calorie\w*|weight|diet\w*|dose|prescri\w*)\b/i;

/**
 * A late marker comes from the person's own sentence. "Midnight", "2am" and
 * "slept at 2 in the morning" all describe the same late window. A bare
 * "late" is not enough, because it can mean late for a bus.
 */
const LATE = new RegExp(
  [
    "midnight",
    "late night",
    "late at night",
    "stayed up",
    "slept at",
    "\\b[1-4](?::[0-5]\\d)?\\s*(?:am\\b|a\\.m\\.?)",
    "\\b[1-4](?::[0-5]\\d)?\\s+in the morning",
    "\\b1[01](?::[0-5]\\d)?\\s*(?:pm\\b|p\\.m\\.?)",
  ].join("|"),
  "i",
);

/**
 * The safe set. A key or a clear label may name the same habit. The answer is
 * one small optional experiment for the same time, never an action the person
 * must adopt. An unclear bad habit gets no idea: the app does not force one.
 */
export function ideaForHabit(habit: string, habitLabel: string, quote: string): string {
  const key = habit.trim().toLowerCase();
  const text = habitLabel.trim().toLowerCase();
  const late = LATE.test(quote);

  if (/^smok|^vap|^nicotine/.test(key) || /\b(?:smoked|smoking|cigarettes?|vaped|vaping|nicotine)\b/.test(text)) {
    return "";
  }
  if (/^scroll|^doomscroll|^phone|^screen/.test(key) || /\b(?:scrolled|scrolling|doomscroll|on my phone|on the phone)\b/.test(text)) {
    return late ? "Choose a time to put the screen away" : "Choose where to keep the phone during focus time";
  }
  if (/^gaming|^game|^video_game/.test(key) || /\b(?:gaming|gamed|video games?|console)\b/.test(text)) {
    return late ? "Choose a time to stop gaming" : "Choose a stopping point before you start";
  }
  if (
    /^late_night|^late_sleep|^slept|^stayed_up|^insomnia/.test(key) ||
    /\b(?:slept at|stayed up|late night|insomnia)\b/.test(text)
  ) {
    return "Choose a time to wind down";
  }
  if (/^drink|^alcohol|^beer|^wine/.test(key) || /\b(?:drank|drinking|beers?|wine|whisk(?:y|ey)|vodka|cocktails?)\b/.test(text)) {
    return "Pause and choose what you want to drink";
  }
  if (
    /^skip|^missed|^no_movement|^no_exercise/.test(key) ||
    /\b(?:skipped|missed)\s+(?:the\s+)?(?:gym|workout|walk|run)\b/.test(text)
  ) {
    return "Choose a small movement that feels manageable";
  }
  if (/^procrast|^putting|^put_/.test(key) || /\b(?:procrastinat|putting (?:it|things) off)\b/.test(text)) {
    return "Choose one small next step";
  }
  if (/^working_late|^worked_late|^work_late|^late_work/.test(key) || /\b(?:worked late|working late|stayed late|late at (?:the )?(?:office|work))\b/.test(text)) {
    return "Choose a time to pause work";
  }

  return "";
}

/**
 * Fills an empty `replacement` on a bad habit with one idea for the same time.
 * A saved reading or the sample already carries its idea and is left alone.
 */
export function offerIdeas(proposals: Proposal[]): Proposal[] {
  return proposals.map((proposal) => {
    if (proposal.polarity !== "bad" || proposal.replacement.trim()) return proposal;
    if (UNSAFE_IDEA.test(proposal.label)) return proposal;
    const idea = ideaForHabit(proposal.habit, proposal.label, proposal.quote);
    if (!idea) return proposal;
    return { ...proposal, replacement: idea };
  });
}
