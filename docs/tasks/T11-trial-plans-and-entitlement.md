# T11: Trial, plans and entitlement

Milestone: M1 · Type: build · Depends on: T06, T07

## What to build
The seven-day trial starts at sign-up. Plans show $6.99 a month or $49 a year in cents, with a clearly marked demo checkout. Access is computed from timestamps: writing, calendar, Now, history and export stay free; future horizons, trade previews and new tests lock.

## Blocks
Subscriptions, Money as cents

## Done when
- [ ] Entitlement is computed on read from onboarding time, first-future time and subscription dates; there is no background job and no stored `isPaid` flag.
- [ ] The trial lasts seven days, needs no card, and is extended only by the first-future grace (until the first future is confirmed or 30 days after sign-up, whichever comes first) and the one-time seven-day first-future week.
- [ ] Plans show both prices in cents, the billing period, what stays free and a visible "demo checkout" label.
- [ ] Demo checkout creates a monthly or yearly subscription with `demo: true` and correct start/end dates; cancel returns to the free state.
- [ ] After access ends, future horizons, trade previews and test creation show a calm paywall; writing, calendar, Now, history and export still work.
- [ ] The trial chip appears only in the topbar and reads the remaining days without nagging.
- [ ] Date arithmetic is DST-safe and tested across month and year boundaries.

## How to test
- Code tests: trial day 0/7/8, grace before and after first future, 30-day cap, first-future week, active monthly/yearly, expiry, leap day and DST.
- App test: active trial, grace, paywall, demo checkout, cancel.
- Playwright: paywall and demo checkout.
- By hand: the paywall is clear but not punishing, and free access is obvious.

## Design
docs/design/screens/plans.html. Build the plan card, trial chip and paywall banner.

## Needs from you
None
