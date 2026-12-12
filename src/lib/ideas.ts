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

type Ideas = [string, string, string, ...string[]] | [];

// A single sentence may cover the entire day. Locate the specific occurrence
// before reading time cues, even when several habits share the same quote.
function localContext(quote: string, match: string, label: string, activity: RegExp): string {
  const parts = quote.split(/[,;!?]|\band\s+(?=(?:after|before|then|later|at|(?:I\s+)?(?:went|got|did|had|watched|played|started|scroll\w*|gamed))\b)/i);
  const relevant = parts.filter(part => activity.test(part));
  const highlighted = match && quote.includes(match) && activity.test(match) ? match : "";
  const specific = relevant.find(part => highlighted && part.includes(highlighted))
    ?? relevant.find(part => highlighted && highlighted.includes(part.trim()))
    ?? relevant.find(part => part.toLowerCase().includes(label.toLowerCase()))
    ?? relevant.find(part => LATE.test(label) && LATE.test(part))
    ?? relevant[0];
  if (!specific) return highlighted || quote;
  const previous = parts[parts.indexOf(specific) - 1];
  if (previous && /\b(?:woke up|on waking|after lunch|after dinner|after midnight|before bed)\s*$/i.test(previous)) {
    return previous + " " + specific;
  }
  return specific;
}

const SCROLL = /\b(?:scroll\w*|doomscroll\w*|phone|social media|tiktok|instagram|reddit|twitter|screen time|reels)\b/i;
const GAME = /\b(?:gaming|game[sd]?|video games?|console|playstation|xbox)\b/i;
const SMOKE = /\b(?:smoke[ds]?|smoking|cigarettes?|vape[ds]?|vaping|nicotine|tobacco)\b/i;
const MORNING = /\b(?:woke up|wake up|waking|morning|first thing|before breakfast|on waking)\b/i;

export function ideasForHabit(habit: string, label: string, quote: string, match = ""): Ideas {
  const key = habit.toLowerCase().replace(/[_-]/g, " ");
  const text = key + " " + label;
  if (UNSAFE_IDEA.test(text)) return [];

  if (SMOKE.test(text)) {
    const moment = localContext(quote, match, label, SMOKE);
    const afterMeal = /after (?:breakfast|lunch|dinner|a meal)/i.test(moment);
    return [
      afterMeal ? "Enjoy a piece of fruit after your meal instead of a smoke" : "Eat a piece of fruit",
      "Take a short walk",
      "Listen to a favorite song",
      "Read a few pages of a book on your break",
      "Sketch something nearby during the break",
    ];
  }
  if (GAME.test(text)) {
    const moment = localContext(quote, match, label, GAME);
    if (LATE.test(moment) || LATE.test(text)) return [
      "Swap the last round for a quiet song before bed",
      "Save your game and set out tomorrow’s clothes",
      "Log off with your teammates and start your bedtime routine",
    ];
    return [
      "Swap one round for a quick stretch",
      "Try a short puzzle away from the screen",
      "Invite a friend to play a board game",
      "Practice a song on an instrument for ten minutes",
    ];
  }
  if (SCROLL.test(text) || /^screen\b/.test(key)) {
    const moment = localContext(quote, match, label, SCROLL);
    if (LATE.test(moment) || LATE.test(text) || /\b(?:bedtime|in bed|before bed|nighttime|night scrolling)\b/i.test(text + " " + moment)) return [
      "Put the phone aside and read a page of a book",
      "Charge your phone across the room and dim the lights",
      "Write down one thought from the day before bed",
      "Listen to a quiet song with the screen off",
    ];
    if (MORNING.test(moment) || MORNING.test(text)) return [
      "Open the curtains before checking your phone",
      "Make your bed while your phone stays on the charger",
      "Write your first priority for the morning on paper",
      "Take a short walk before opening your feed",
    ];
    return [
      "Put the phone down and take a short walk",
      "Send a message to one friend instead of browsing the feed",
      "Draw something you can see around you",
      "Listen to a song with your phone face down",
    ];
  }
  if (/\b(?:late night|late sleep|slept|stayed up|insomnia|bedtime|sleeping late|staying up)\b/i.test(text)) return [
    "Dim the lights and read a few pages before bed",
    "Set a reminder to start winding down",
    "Prepare tomorrow’s essentials before getting into bed",
  ];
  if (/\b(?:coffee|caffeine|energy drinks?|soda)\b/i.test(text)) return [
    "Make a caffeine-free version of your usual drink",
    "Fill a glass of water before reaching for another refill",
    "Take your usual drink break outside for a few minutes",
  ];
  if (/\b(?:drank|drink\w*|alcohol|beers?|wine|whisk(?:y|ey)|vodka|cocktails?)\b/i.test(text)) return [
    "Try sparkling water with lime",
    "Make an alcohol-free version of your usual drink",
    "Meet a friend for tea instead of drinks",
  ];
  if (/\b(?:skipped|missed|no)\s+(?:the\s+)?(?:movement|exercise|gym|workout|run|walk)\b/i.test(text)) return [
    "Take a short walk around the block",
    "Do a few stretches while the kettle boils",
    "Move to one favorite song at home",
    "Arrange a walk with a friend",
  ];
  if (/\b(?:procrastinat\w*|putting (?:it |things )?off|put (?:it |things )?off|delaying tasks)\b/i.test(text)) return [
    "Set a two-minute timer and start the first step",
    "Break the task into three small actions on paper",
    "Ask a friend to join you for a short focus session",
  ];
  if (/\b(?:work(?:ed|ing)? late|late work|stayed late|late at (?:the )?(?:office|work)|overwork\w*)\b/i.test(text)) return [
    "Write down tomorrow’s first task and close your laptop",
    "Set a stopping alarm and silence work notifications",
    "End the workday with a walk away from your desk",
  ];
  if (/\b(?:argu\w*|yell\w*|shout\w*|snapp\w*|interrupt\w*)\b/i.test(text)) return [
    "Pause and ask one question before replying",
    "Repeat what you heard to check you understood",
    "Write your response privately before saying it aloud",
  ];
  if (/\b(?:overspend\w*|overspent|impulse|shopping|splurg\w*)\b/i.test(text)) return [
    "Save the item to a wish list and revisit it tomorrow",
    "Check what you already own before buying another",
    "Compare the price with your spending plan",
  ];
  if (/\b(?:clutter|mess|chores|dishes)\b/i.test(text)) return [
    "Put away three things before leaving the room",
    "Clear one surface while a song plays",
    "Give one frequently misplaced item a permanent spot",
  ];
  if (/\b(?:ruminat\w*|overthink\w*|worr(?:y|ied|ies)\w*)\b/i.test(text)) return [
    "Write down the thought and one thing you can do now",
    "Take a walk and notice three sounds around you",
    "Talk the thought through with a friend",
  ];
  if (/\b(?:television|tv|netflix|youtube|binge watching|videos?|movies?|episodes?|streaming)\b/i.test(text)) return [
    "Swap the next episode for a chapter of a book",
    "Turn off autoplay and take a stretch break at the credits",
    "Talk about what you watched instead of starting another show",
  ];
  if (/\b(?:snooz\w*|overslept|oversleep\w*)\b/i.test(text)) return [
    "Put the alarm far enough away to stand up to turn it off",
    "Open the blinds when the first alarm rings",
    "Lay out tomorrow’s clothes before bed",
  ];
  if (/\b(?:multitask\w*|distract\w*|task switching|notifications?|checking email)\b/i.test(text)) return [
    "Close unrelated tabs and finish one small task",
    "Set a specific time to check messages",
    "Keep a paper list of interruptions to revisit later",
  ];
  if (/\b(?:isolat\w*|avoid\w* friends|ignoring messages|withdrawn)\b/i.test(text)) return [
    "Reply to one message you’ve been meaning to answer",
    "Invite someone you trust for a walk",
    "Send a short voice note to a friend",
  ];
  // For unfamiliar labels, let the writer identify the cue and the alternative.
  const topic = label.trim().slice(0, 35) || "this habit";
  return [
    "Note what happened just before “" + topic + "”",
    "Pause before “" + topic + "” and name what you need",
    "Plan a different response to “" + topic + "”",
  ];
}

export function ideaForHabit(habit: string, label: string, quote: string, match = ""): string {
  return ideasForHabit(habit, label, quote, match)[0] ?? "";
}

/**
 * Fills an empty `replacement` on a bad habit with one idea for the same time.
 * A saved reading or the sample already carries its idea and is left alone.
 */
export function offerIdeas(proposals: Proposal[]): Proposal[] {
  return proposals.map((proposal) => {
    if (proposal.polarity !== "bad" || proposal.replacement.trim()) return proposal;
    if (UNSAFE_IDEA.test(proposal.label)) return proposal;
    const idea = ideaForHabit(proposal.habit, proposal.label, proposal.quote, proposal.match);
    if (!idea) return proposal;
    return { ...proposal, replacement: idea };
  });
}
