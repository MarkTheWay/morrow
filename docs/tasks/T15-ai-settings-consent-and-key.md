# T15: AI settings, consent and key storage

Milestone: M2 · Type: build · Depends on: T09

## What to build
The person can turn on an optional OpenAI-compatible reader, enter an endpoint, model and key, give explicit consent, test the connection, and turn it off again. The key is masked, stored separately and never exported.

## Blocks
API keys, Secure defaults

## Done when
- [ ] The AI reader is off on a fresh install; enabling it requires an explicit consent checkbox that names the provider, the text sent and the provider's retention.
- [ ] The endpoint must be https, or http on localhost/127.0.0.1; the model and key are required and validated before saving.
- [ ] The key is stored in a separate `morrow.ai.v1` record, masked in the UI, removable in one action, and never included in an export or a log.
- [ ] Changing the endpoint or model invalidates consent and requires a new consent before the next read.
- [ ] Test connection uses a short timeout, reports CORS, auth and model errors in plain words, and never sends journal text.
- [ ] Turning the reader off stops all calls and leaves the on-device reader in place.
- [ ] A local-only entry is excluded even when the AI reader is on, and the screen says so.

## How to test
- Code tests: URL validation, consent fingerprint, key exclusion, local-only exclusion, error mapping.
- App test: enable, consent, save, mask, test failure, re-consent after model change, remove key.
- Playwright: settings AI section with a mocked endpoint.
- By hand: confirm the key is never visible in full after saving and never appears in an export.

## Design
docs/design/screens/settings.html. Build the AI settings section and its warning banner.

## Needs from you
None
