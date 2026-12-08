import { handleAi, type AiEnv } from "./ai";
import { handleTranscribe, type TranscribeEnv } from "./transcribe";

/**
 * The only server-side routes in Morrow. Static assets are served by
 * Cloudflare before this script runs; `run_worker_first` sends `/api/*` here.
 */
type Env = AiEnv & TranscribeEnv;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/ai/chat/completions") {
      return handleAi(request, env);
    }
    if (pathname === "/api/transcribe") {
      return handleTranscribe(request, env);
    }
    if (pathname.startsWith("/api/")) {
      return new Response(JSON.stringify({ error: "Not found." }), {
        status: 404,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }
    return new Response("Not found.", { status: 404 });
  },
};
