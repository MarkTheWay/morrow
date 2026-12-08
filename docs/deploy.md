# Deploying Morrow to Cloudflare

Morrow is a static Vite app plus two Worker routes. Cloudflare serves the built
files and answers `POST /api/ai/chat/completions` and `POST /api/transcribe`.
The journal never leaves the browser; the Worker only forwards the page the
person asked to read, or the audio of a note they chose to record.

## What gets deployed

| Piece | Where it lives | What it does |
|---|---|---|
| The app | `dist/`, served as Worker static assets | The whole journal, stored in the visitor's browser |
| The AI route | `worker/index.ts`, `worker/ai.ts` | Validates the request, attaches the key, forwards to Numes, and falls back to Workers AI |
| The voice route | `worker/transcribe.ts` | Checks one audio body and returns text from Cloudflare's Whisper model |
| The key | Cloudflare Worker secret `NUMES_API_KEY` | Never in the bundle, the browser or an export |
| The primary model | `vars.NUMES_MODEL` in `wrangler.jsonc` | `deepseek/deepseek-v4.1-flash:free` unless changed |
| The backup model | `ai.binding` + `vars.WORKERS_AI_MODEL` | `@cf/google/gemma-4-26b-a4b-it` when the primary is at capacity |
| The speech model | `ai.binding` + `vars.WHISPER_MODEL` | `@cf/openai/whisper-large-v3-turbo` for voice notes |

Only `/api/*` runs the Worker (`run_worker_first`). Every other request is a
static asset and does not count against Worker requests.

## Current test deployment

The app is live at `https://morrow.sevendaystudio.workers.dev`. Each visitor's
journal stays in that visitor's browser, so the link is safe to share with
friends and family; they will each start with an empty journal.

## First deploy

1. Log in to Cloudflare once:

   ```powershell
   npx wrangler login
   ```

   This repository is already authenticated as `journeymycoding@gmail.com`.
   Check with `npx wrangler whoami`.

2. Store the provider key. This prompts for the value and never puts it in
   shell history:

   ```powershell
   npm run cf:secret
   ```

   Paste the Numes key when asked. Rotate it first if it has been shared in a
   chat, a screenshot or a commit.

3. Build, dry-run and deploy:

   ```powershell
   npm run check
   npm run cf:deploy
   ```

   The first deploy prints a URL such as
   `https://morrow.<subdomain>.workers.dev`. That is the link to share.

4. Verify the routes and the page:

   ```powershell
   curl.exe -i https://morrow.<subdomain>.workers.dev/api/ai/chat/completions
   curl.exe -i -X POST https://morrow.<subdomain>.workers.dev/api/transcribe
   ```

   A `405` with `allow: POST` means the Worker is live. A `404` means the route
   did not deploy. Then open the site, write a page and press **Read the day**.
   If the primary provider is at capacity, the backup model answers; the page
   still reads without a retry. Press the microphone, speak, and stop: the
   transcript should come back in a few seconds.

5. Watch logs without journal text:

   ```powershell
   npm run cf:tail
   ```

   Worker logs carry status codes and timings only. Never add page text,
   prompts, quotes or keys to a log line.

## Local development

- `npm run dev` uses the Vite proxy and reads `NUMES_API_KEY` from `.env.local`.
  It has no Workers AI binding, so `/api/transcribe` answers `503`; use
  `npm run cf:dev` to test a real voice note.
- `npm run cf:dev` builds, then runs the real Worker with `.dev.vars`:

  ```powershell
  Copy-Item .dev.vars.example .dev.vars
  # fill in NUMES_API_KEY in .dev.vars
  npm run cf:dev
  ```

  `.dev.vars` is gitignored. Do not commit it.

## Updating

```powershell
npm run check
npm run cf:deploy
```

`npm run check` ends with `wrangler deploy --dry-run`, so a broken Worker fails
the check before it reaches Cloudflare.

To roll back to the previous version:

```powershell
npx wrangler rollback
```

To change the model, edit `vars.NUMES_MODEL` in `wrangler.jsonc` and deploy.
To change the key, run `npm run cf:secret` again.

## Custom domain (optional)

In the Cloudflare dashboard: **Workers & Pages → morrow → Settings → Domains &
Routes → Add custom domain**. Cloudflare creates the DNS record and certificate.
The same `_headers` and Worker route apply to the new hostname.

## What is already hardened

- `public/_headers` sends CSP, `X-Frame-Options: DENY`, `nosniff`,
  `no-referrer`, a restrictive `Permissions-Policy`, `X-Robots-Tag: noindex`
  and long-lived caching for hashed assets.
- `public/robots.txt` disallows every crawler.
- The Worker rejects non-POST requests, other origins, non-JSON bodies, more
  than six messages, messages over 24,000 characters, requests over 40,000
  characters, and token budgets over 4,200.
- The client cannot choose the model, enable streaming or add tools. Only
  `messages` and a capped `max_tokens` are forwarded.
- If the primary model is at capacity, the Worker runs a backup model through
  the Workers AI binding with the same capped messages. The browser sees the
  same response shape either way.
- Provider error bodies are not passed to the browser.
- Responses are `no-store`.
- A best-effort per-isolate limit of 30 requests per 10 minutes per IP softens
  accidental loops. It is not a billing guarantee; for a public launch, add a
  Cloudflare rate-limiting rule or a Durable Object counter.
- The voice route accepts only `POST` from its own site, only `audio/*` bodies
  whose first bytes match the declared container, at most 4 MB, and at most 12
  transcriptions per 10 minutes per IP. It returns only `text`; the audio and
  the transcript are never logged or stored, and provider errors are replaced
  with one plain message.
- `public/_headers` allows the microphone for this origin (`microphone=(self)`)
  and keeps camera, geolocation, payment and USB disabled.

## Known limits

- **Each browser is its own journal.** Friends and family get separate
  journals; there is no sync, account or shared data. Export and delete are in
  Settings.
- **The free plan has request limits.** Static asset requests are free and
  unlimited; Worker requests are limited. For a small test group this is far
  above what the app needs.
- **The provider may be at capacity.** The Worker then asks the backup model on
  Cloudflare. If both are unavailable, the app falls back to the on-device
  reader with a plain note. Nothing is lost.
- **The backup has its own free allowance.** Workers AI includes a daily free
  allocation; beyond it, Cloudflare may charge the account. For a small test
  group this is normally far below the limit. Check **Workers & Pages → AI** in
  the dashboard if reads start failing.
- **AI output is not guaranteed.** A habit survives only if its quote is a
  literal sentence from the page; everything else is dropped and the fallback
  is used if the answer cannot be parsed.
- **Voice notes need Workers AI.** They use the same `ai.binding` as the backup
  reader, so they share its daily free allowance. A three-minute note is a few
  hundred kilobytes, well under the 4 MB route cap.
- **No analytics.** There is no dashboard of visitors, by design.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `503` and "not connected" | `NUMES_API_KEY` is missing on the Worker | `npm run cf:secret`, then deploy again |
| `401` / `403` from the provider | Key is wrong or revoked | Rotate the key at Numes, store it again |
| `403` from the Worker | The request came from another site | Open the app on its own URL |
| `429` | Both models are at capacity or the local limiter fired | Wait, or raise the limiter deliberately |
| A page reads but the note says fallback | Both models failed, or the page stopped at safety | Retry, or check the Worker logs |
| `503` on a voice note | `ai.binding` is missing or `/api/transcribe` is served by the plain dev server | Deploy, or use `npm run cf:dev` locally |
| `415` / `413` on a voice note | The browser sent a format the route does not accept, or the clip is over 4 MB | Use a supported browser; keep the note under three minutes |
| `504` on a voice note | Whisper took longer than 75 seconds | Try a shorter note |
| `404` on `/api/...` | Worker route did not deploy | `npm run cf:deploy`, then check `wrangler deployments list` |
| A blank page after deploy | Assets did not upload | Run `npm run build` first; check the deploy output |
| AI works locally, not in production | Secret is local-only | Store it with `npm run cf:secret` |
