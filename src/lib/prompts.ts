/**
 * Twelve prompts, one per day. They rotate by date, so the same day always
 * shows the same prompt and the next day always shows a different one.
 * None of them asks the writer to perform, improve, or confess.
 */
export const PROMPTS = [
  "What did today ask of you?",
  "Where did the hours go?",
  "What did you do that you would want to do again?",
  "What did you notice before you named it?",
  "Who did you speak to, and what stayed with you?",
  "What was the smallest thing that went right?",
  "What did you put off, and what did that buy you?",
  "What felt heavier than it needed to?",
  "What did your body ask for today?",
  "What did you choose when no one was watching?",
  "What would you tell someone about today?",
  "What are you carrying into tomorrow?",
] as const;

function dayNumber(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const stamp = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return Math.floor(stamp / 86_400_000);
}

export function promptFor(date: string): string {
  const index = ((dayNumber(date) % PROMPTS.length) + PROMPTS.length) % PROMPTS.length;
  return PROMPTS[index];
}
