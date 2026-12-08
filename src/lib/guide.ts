/**
 * The first-run walkthrough. It is a short, fixed script: no model writes it,
 * it never reads journal text, and it can be skipped or replayed.
 */
export const GUIDE_KEY = "morrow.guide.v1";

export interface GuideStep {
  id: string;
  title: string;
  body: string;
  /** A stable selector on the current screen. Missing is allowed. */
  target?: string;
  /** Used when the main target is not on the screen yet. */
  fallbackTarget?: string;
  /** Navigate here before the step is shown. */
  route?: string;
  demo?: "lanes";
}

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: "welcome",
    title: "This journal is yours.",
    body: "Morrow keeps the writing in this browser, not in an account. Today is where you write. Future is where saved days become a picture. More holds History, Calendar, Settings and Support.",
    route: "/today",
    target: ".topbar",
  },
  {
    id: "write",
    title: "Write the day as it arrived.",
    body: "Vent, list, or tell the story. Nothing has to be tidy, positive, or short. A draft survives a refresh, and the journal stays on this device.",
    target: ".composer",
  },
  {
    id: "read",
    title: "Let Morrow read it.",
    body: "Press Read the day when you are ready. It sends this page, up to 14 earlier pages, and the habit names already in your history through Morrow's server to the AI reader. Pages that stop at support are never sent.",
    target: ".composer__send-btn",
  },
  {
    id: "lanes",
    title: "Good and Bad are labels on habits.",
    body: "The reading separates what you described into two lanes. Each line keeps the exact sentence it came from, so you can check it. Neither label describes you.",
    route: "/today",
    demo: "lanes",
  },
  {
    id: "control",
    title: "You stay in control.",
    body: "Press Not this on a line that is wrong, and Undo to restore it. Then press Save this reading. Saving marks the reading but leaves the page open until midnight.",
    route: "/today",
    target: ".today-save",
    fallbackTarget: ".composer",
  },
  {
    id: "future",
    title: "The future is a picture, not a score.",
    body: "Each part of the radar is built from saved reading days. Press a part to see the habits behind it, how often they appeared, and the sentences that named them.",
    route: "/future",
    target: ".domain-field",
  },
  {
    id: "scenario",
    title: "A pattern can point ahead.",
    body: "Scenario cards say what a repeated pattern could make easier or harder. They are general possibilities, not predictions. A Bad habit may offer one small experiment; press Try this only if it fits, and Let it go whenever you want.",
    route: "/future",
    target: ".scenario-block",
    fallbackTarget: ".domain-detail",
  },
  {
    id: "more",
    title: "Everything else lives in More.",
    body: "History tells the last three weeks as a story. Calendar shows gaps as silence, not failure. Settings checks the AI connection and exports or deletes everything. Support is always there.",
    target: ".topnav__more",
  },
  {
    id: "done",
    title: "You know the loop.",
    body: "Write the day. Read it. Correct what is wrong. Save it. Open Future when you want to see what the saved days add up to.",
  },
];

export function hasSeenGuide(): boolean {
  if (typeof localStorage === "undefined") return true;
  try {
    return localStorage.getItem(GUIDE_KEY) === "seen";
  } catch {
    return true;
  }
}

export function markGuideSeen(): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(GUIDE_KEY, "seen");
  } catch {
    // A private-mode store can refuse the write. The walkthrough can still be
    // opened from More; nothing else depends on this flag.
  }
}
