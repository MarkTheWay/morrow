type Level = "info" | "warn" | "error";

interface LogLine {
  time: string;
  level: Level;
  message: string;
  detail?: string;
}

/**
 * Structured logs carry technical facts only. Journal text, quotes, prompts
 * and secrets must never be passed here.
 */
export function logEvent(level: Level, message: string, detail?: unknown): void {
  const line: LogLine = { time: new Date().toISOString(), level, message };
  if (detail !== undefined && detail !== null) {
    if (detail instanceof Error) {
      line.detail = `${detail.name}: ${detail.message}`.slice(0, 240);
    } else if (typeof detail === "string") {
      line.detail = detail.slice(0, 240);
    } else if (typeof detail === "number" || typeof detail === "boolean") {
      line.detail = String(detail);
    }
  }
  const output = JSON.stringify(line);
  if (level === "error") console.error(output);
  else if (level === "warn") console.warn(output);
  else console.info(output);
}
