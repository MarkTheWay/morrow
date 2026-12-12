import { useEffect, useRef, useState } from "react";
import { dateKey, daysBetween, todayKey } from "./dates";
import { sealPastEntries } from "../state/store";

/**
 * Today's key, kept correct while the app stays open across midnight.
 * When the date turns, every unsealed past day is sealed first.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayKey());
  const current = useRef(today);

  useEffect(() => {
    let timer = 0;

    function refresh() {
      const next = todayKey();
      if (next === current.current) return;
      current.current = next;
      sealPastEntries(next);
      setToday(next);
    }

    function schedule() {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(() => {
        refresh();
        schedule();
      }, Math.max(1, midnight.getTime() - now.getTime()));
    }

    schedule();
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        window.clearTimeout(timer);
        refresh();
        schedule();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return today;
}

/** Day 1 is the day the journal started. */
export function dayNumber(startIso: string | null, today: string): number {
  if (!startIso) return 1;
  // The timestamp is UTC, but a journal day is local. Reading the ISO string
  // directly would call a journal started at 00:15 in UTC+3 "yesterday" and
  // show Day 2 on its first morning.
  const started = new Date(startIso);
  if (Number.isNaN(started.getTime())) return 1;
  const start = dateKey(started);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return 1;
  return Math.max(1, daysBetween(start, today) + 1);
}

/** How many of the seven days have fully passed. */
export function daysWoven(startIso: string | null, today: string): number {
  return Math.max(0, Math.min(7, dayNumber(startIso, today) - 1));
}
