import type { Proposal } from "./types";

/**
 * An idea is not an extracted habit. It is one small, optional alternative
 * that fits the same time as the bad habit. The app keeps a short list of
 * replacement activities, so no model can invent a habit or a medical claim.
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
 * must adopt. Unfamiliar habits get a brief pause to notice the trigger.
 */
export function ideaForHabit(habit: string, habitLabel: string, quote: string): string {
  const key = habit.trim().toLowerCase();
  const text = key.replace(/[_-]/g, " ") + " " + habitLabel.trim().toLowerCase();
  if (UNSAFE_IDEA.test(text)) return "";
  const late = LATE.test(quote);

  if (/^smok|^vap|^nicotine/.test(key) || /\b(?:smoke|smoked|smoking|cigarettes?|vape|vaped|vaping|nicotine|tobacco)\b/.test(text)) {
    return /after (?:breakfast|lunch|dinner|a meal)/i.test(quote)
      ? "Enjoy a piece of fruit after your meal instead of a smoke"
      : "Swap a smoking break for a short walk with a piece of fruit";
  }
  if (/^scroll|^doomscroll|^phone|^screen/.test(key) || /\b(?:scrolled|scrolling|doomscrolling|doomscroll|social media|tiktok|instagram|on my phone|on the phone)\b/.test(text)) {
    return late ? "Put the phone aside and read a page of a book" : "Put the phone down and take a short walk";
  }
  if (/^gaming|^game|^video_game/.test(key) || /\b(?:gaming|gamed|video games?|console)\b/.test(text)) {
    return late ? "Swap the last round for a quiet song before bed" : "Swap one round for a quick stretch";
  }
  if (
    /^late_night|^late_sleep|^slept|^stayed_up|^insomnia/.test(key) ||
    /\b(?:slept at|stayed up|late night|insomnia)\b/.test(text)
  ) {
    return "Dim the lights and read a few pages before bed";
  }
  if (/^drink|^alcohol|^beer|^wine/.test(key) || /\b(?:drank|drinking|beers?|wine|whisk(?:y|ey)|vodka|cocktails?)\b/.test(text)) {
    return "Try sparkling water with lime";
  }
  if (
    /^(?:skipped|missed|no)_(?:movement|exercise|gym|workout|run|walk)/.test(key) ||
    /\b(?:skipped|missed)\s+(?:the\s+)?(?:gym|workout|walk|run)\b/.test(text)
  ) {
    return "Take a short walk around the block";
  }
  if (/^procrast|^putting|^put_/.test(key) || /\b(?:procrastinat|putting (?:it|things) off)\b/.test(text)) {
    return "Set a two-minute timer and start the first step";
  }
  if (/^working_late|^worked_late|^work_late|^late_work/.test(key) || /\b(?:worked late|working late|stayed late|late at (?:the )?(?:office|work))\b/.test(text)) {
    return "Write down tomorrow’s first task and close your laptop";
  }

  if (/\b(?:argu\w*|yell\w*|shout\w*|snapp\w*|interrupt\w*)\b/.test(text)) {
    return "Pause and ask one question before replying";
  }
  if (/\b(?:overspend\w*|overspent|impulse|shopping|splurg\w*)\b/.test(text)) {
    return "Save the item to a wish list and revisit it tomorrow";
  }
  if (/\b(?:clutter|mess|chores|dishes)\b/.test(text)) {
    return "Put away three things before leaving the room";
  }
  if (/\b(?:ruminat\w*|overthink\w*|worry\w*)\b/.test(text)) {
    return "Write down the thought and one thing you can do now";
  }
  if (/\b(?:television|tv|netflix|binge watching|videos)\b/.test(text)) {
    return "Swap the next episode for a chapter of a book";
  }
  return "Pause and write one line about what you need in that moment";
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
