# T14: Optional Numes setup and spending controls

Milestone: M2 · Type: you

## Setup
1. For a live primary-provider check, create a dedicated Numes key and review the account's spending limits. Keep credentials out of chat and source control.
2. Follow [the deployment guide](../deploy.md). Use `npm run cf:secret` to enter `NUMES_API_KEY` at the Worker secret prompt. For local development use the ignored environment file specified for your dev server.
3. Keep credentials on the server. Neither the journal UI nor browser storage needs a key.

## How to test
- Run `npm run check` with mocked provider responses even when a live key is unavailable.
- For a configured deployment, use **Settings → AI reader → Check the connection**. Inspect the browser request for the fixed probe and absence of credentials or journal text.
- A successful probe can come from the Cloudflare backup. Verify the primary separately using provider usage metadata before reporting it as tested. Report skipped live checks explicitly.
