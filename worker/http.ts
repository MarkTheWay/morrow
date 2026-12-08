/**
 * Small HTTP helpers shared by the Worker routes. They keep every route's
 * boundary checks and log lines in one place, and they never touch journal
 * text, audio or secrets.
 */

export interface WorkersAiBinding {
  run(model: string, inputs: Record<string, unknown>): Promise<unknown>;
}

export function json(body: unknown, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });
}

export function logFailure(message: string, detail: string): void {
  console.error(JSON.stringify({ time: new Date().toISOString(), level: "error", message, detail }));
}

export function logWarning(message: string, detail: string): void {
  console.warn(JSON.stringify({ time: new Date().toISOString(), level: "warn", message, detail }));
}

export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * A browser request carries an Origin. A different site must not be able to
 * use these routes as a free proxy. Requests without an Origin are
 * server-to-server calls and are allowed through.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export type RateLimiter = (key: string, now?: number) => boolean;

/**
 * A best-effort, per-isolate limiter. It is deliberately small: Cloudflare may
 * run several isolates, so this softens accidental loops rather than acting as
 * a billing guarantee. Real abuse control belongs in Cloudflare's rate limits.
 */
export function createRateLimiter(limit: number, windowMs: number): RateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (key, now = Date.now()) => {
    if (buckets.size > 500) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    const bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (bucket.count >= limit) return false;
    bucket.count += 1;
    return true;
  };
}
