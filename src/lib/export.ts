import { formatLongDate } from "./dates";
import type { AppData } from "./types";

export function buildJsonExport(data: AppData): string {
  const payload = {
    app: "Morrow",
    schemaVersion: data.schemaVersion,
    exportedAt: new Date().toISOString(),
    profile: data.profile,
    moods: data.moods ?? {},
    entries: data.entries.filter((e) => !e.sample),
    observations: data.observations.filter((o) => !o.sample),
    tests: data.tests,
    subscription: data.subscription,
    safety: data.safety,
    focus: data.focus && !data.focus.sample ? data.focus : null,
    note: "Morrow stores no provider key in this browser and never includes one in an export.",
  };
  return JSON.stringify(payload, null, 2);
}

export function buildMarkdownExport(data: AppData): string {
  const lines: string[] = ["# Morrow", ""];
  if (data.profile.name) lines.push(`Journal of ${data.profile.name}.`, "");
  lines.push(`Exported ${new Date().toLocaleString()}.`, "");
  for (const [day, mood] of Object.entries(data.moods ?? {}).sort()) lines.push(day + " · " + mood, "");
  if (data.focus && !data.focus.sample) {
    lines.push("Experiment: " + data.focus.replacement, "Completed: " + (data.focus.completed ?? []).join(", "), "");
  }
  const entries = [...data.entries].filter((e) => !e.sample).sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const entry of entries) {
    lines.push(`## ${formatLongDate(entry.date)}`, "");
    lines.push(entry.text.trim(), "");
    if (entry.safetySaved) lines.push("_Saved without analysis._", "");
    if (entry.sealedAt) {
      lines.push(`_Sealed ${entry.sealedBy === "midnight" ? "at midnight" : "by you"}._`, "");
    } else if (entry.savedAt) {
      const saved = new Date(entry.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      lines.push(`_Reading saved at ${saved}; the page stayed open until midnight._`, "");
    }
    const observations = data.observations.filter((o) => o.entryId === entry.id && !o.sample);
    if (observations.length) {
      lines.push("**Habits read from this day**", "");
      for (const obs of observations) {
        lines.push(`- ${obs.polarity === "good" ? "Good" : "Bad"} · ${obs.label}`);
        lines.push(`  > ${obs.quote}`);
      }
      lines.push("");
    }
  }
  if (data.focus && !data.focus.sample) {
    lines.push("## Your experiment", "");
    lines.push(`Instead of ${data.focus.label}: ${data.focus.replacement}.`, "");
    lines.push("The idea is a suggestion for that time, not advice.", "");
    lines.push(`Chosen ${formatLongDate(data.focus.startDate)}.`, "");
  }
  lines.push("---", "Morrow is not medical care. This export summarizes your journal entries.");
  return lines.join("\n");
}

export function downloadFile(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
