const DAY_MS = 24 * 60 * 60 * 1000;

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayKey(now = new Date()): string {
  return dateKey(now);
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
}

/** True only for a real calendar day written as YYYY-MM-DD. */
export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return dateKey(parseDateKey(value)) === value;
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function daysBetween(from: string, to: string): number {
  const a = parseDateKey(from).getTime();
  const b = parseDateKey(to).getTime();
  return Math.round((b - a) / DAY_MS);
}

export function lastNDays(today: string, n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) days.push(addDays(today, -i));
  return days;
}

export function weekIndex(date: string, today: string): number {
  const diff = daysBetween(date, today);
  if (diff < 0 || diff > 20) return -1;
  return Math.floor(diff / 7);
}

export function formatLongDate(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatShortDate(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function formatMonthYear(year: number, month: number): string {
  return new Date(year, month, 1, 12).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

export function monthGrid(year: number, month: number): { key: string; day: number; inMonth: boolean }[] {
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() + 6) % 7;
  const cells: { key: string; day: number; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(year, month, 1 - offset + i, 12);
    cells.push({ key: dateKey(d), day: d.getDate(), inMonth: d.getMonth() === month });
  }
  return cells;
}

export function isoNow(now = new Date()): string {
  return now.toISOString();
}

export function daysLeft(endIso: string, now = new Date()): number {
  return Math.max(0, Math.ceil((new Date(endIso).getTime() - now.getTime()) / DAY_MS));
}

export function addMonthsIso(iso: string, months: number): string {
  const d = new Date(iso);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d.toISOString();
}

export function addDaysIso(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * DAY_MS).toISOString();
}
