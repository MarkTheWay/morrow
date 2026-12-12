# T15: AI settings and connection check

Milestone: M2 · Type: build · Depends on: T09

## What to build
Explain the always-on reader and the data sent when someone chooses **Read the day**. Keep provider configuration in the Worker. See [the deployment guide](../deploy.md).

## Done when
- [ ] Settings names Numes and the Cloudflare backup, explains the page and history limits and identifies the habit information sent.
- [ ] The browser uses the same-origin `/api/ai/chat/completions` route. Only the server supplies provider credentials and chooses the upstream model.
- [ ] No provider secret appears in the UI, browser storage, client bundle, browser requests, exports or logs.
- [ ] **Check the connection** uses a fixed probe with a 12-second timeout. It reports errors in plain language and sends no journal content.
- [ ] Settings explains when safety checks or size limits prevent a remote read and how the on-device fallback works.

## How to test
- Intercept the route in Playwright. Check the probe payload, successful response, timeout and unavailable route with synthetic data.
- Use a fake server secret in Worker tests. Verify upstream authentication and check that client-visible responses, stored data and exports exclude the fake value.
- Review the disclosure and keyboard access at desktop and phone widths.
