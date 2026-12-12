# Morrow sign-in

Supabase Auth creates an identity on first sign-in. The name on the journal form is an optional display name. Accounts do not sync entries or protect the public AI and transcription endpoints.

## Before enabling accounts

With both build variables absent, the app keeps the existing browser-only flow. With either set, the app requires a valid configuration for sign-in. Back up existing journals from Settings before switching. Old local journals remain in the original browser storage and become inaccessible from the signed-in UI. They are never assigned to the first person who signs in on a shared computer. A build without the two variables can still open them on the original origin.

## Configure the service

1. Create a Supabase project. Under Authentication, set the site URL to `https://morrow.sevendaystudio.workers.dev/`. Allow that exact redirect URL. For development add the exact local origin and trailing slash, for example `http://127.0.0.1:3030/`.
2. Register web applications for [Google](https://supabase.com/docs/guides/auth/social-login/auth-google), [Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple) and [Microsoft Azure](https://supabase.com/docs/guides/auth/social-login/auth-azure). Use the callback URL shown by Supabase for each provider, typically `https://PROJECT_REF.supabase.co/auth/v1/callback`. Enable each provider in Supabase and enter its credentials there. The sign-in screen lists all three.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Cloudflare **build** environment or in a local ignored `.env.local` before building. Use the HTTPS project URL and public `sb_publishable_` key. Never put a secret, service role key or OAuth client secret in a Vite variable.
4. Rebuild and deploy. Test each provider in a fresh browser, then sign out from Settings and check that opening `#/today` requires sign-in again. Verify that signing back in on the same browser restores the right journal.

Entries, drafts and the walkthrough are stored by verified user ID in browser storage. Anyone with access to that browser profile can inspect unencrypted storage. Sign-out ends the local session. Clearing a journal in Settings only removes that journal's local data. Account deletion is managed separately in Supabase Auth.
