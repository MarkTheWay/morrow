import { useState } from "react";
import { Banner } from "../components/common";
import { createDemoSubscription, getEntitlement } from "../lib/entitlement";
import { formatShortDate } from "../lib/dates";
import { logEvent } from "../lib/log";
import { isSampleRoute, navigate } from "../lib/route";
import { setSubscription, useMorrow } from "../state/store";
import { MONTHLY_CENTS, YEARLY_CENTS, type PlanId } from "../lib/types";

function price(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function Plans() {
  const { data } = useMorrow();
  const access = getEntitlement(data);
  const sample = isSampleRoute();
  const [confirming, setConfirming] = useState<PlanId | null>(null);
  const [message, setMessage] = useState("");
  const base = sample ? "#/sample" : "#";

  const active = data.subscription;
  const trialLine =
    access.status === "trial"
      ? `${access.trialDaysLeft} day${access.trialDaysLeft === 1 ? "" : "s"} left in the trial. No card.`
      : access.status === "grace"
        ? "The trial ended before the evidence arrived. The rate comparison stays open until 30 days after sign-up."
        : access.status === "subscribed"
            ? `Your ${active?.plan === "monthly" ? "monthly" : "annual"} demo plan is active.`
            : access.status === "onboarding"
              ? "Start a journal to begin the seven days."
              : "The rate comparison is part of the paid journal. The rest stays free.";

  function activate(plan: PlanId) {
    if (sample) {
      setMessage("Sample days cannot start a plan or a trial. Start a journal to try the access rules.");
      return;
    }
    setSubscription(createDemoSubscription(plan));
    logEvent("info", "subscription.activated.demo", plan);
    setConfirming(null);
    navigate("/patterns");
  }

  return (
    <div className="safety-page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="safety-topbar">
        <a className="brand brand--small" href={`${base}/today`} aria-label="Morrow">
          <span className="brand__name">Morrow</span>
          <span className="brand__mark" aria-hidden="true" />
        </a>
        <a className="link link--quiet" href={`${base}/today`}>
          Back to today
        </a>
      </div>
      <main id="main" className="plans-page">
        <div className="plans-head">
          <div className="plans-head__meta">
            <span className="eyebrow">Plans</span>
            {access.status === "trial" ? (
              <span className="chip chip--sun">Trial · {access.trialDaysLeft} days left</span>
            ) : active ? (
              <span className="chip chip--moss">Active · demo</span>
            ) : null}
          </div>
          <h1 style={{ marginTop: 14 }}>The journal stays yours.</h1>
          <p>
            Writing, your calendar, history and export stay free. The rate comparison and seven-day tests are the
            paid part. No card was needed to start, and no card is needed to keep writing.
          </p>
        </div>

        {message ? (
          <Banner tone="clay" title="Nothing was changed.">
            {message}
          </Banner>
        ) : null}

        <div className="banner banner--quiet">
          <div className="banner__content">
            <span className="banner__title">{trialLine}</span>
            <span className="banner__body">
              {active
                ? `Demo billing. Your plan runs to ${formatShortDate(active.end.slice(0, 10))}. No money was taken.`
                : "A demo plan turns on the access rule in this browser only. No payment provider is contacted."}
            </span>
          </div>
        </div>

        {confirming ? (
          <div className="plan-confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">Activate the {confirming === "monthly" ? "monthly" : "annual"} demo?</h2>
            <p>
              No card. No payment. This only switches the access rule so the rate comparison opens in this browser. You can
              cancel it in Settings.
            </p>
            <div className="cluster">
              <button className="btn btn--primary" type="button" onClick={() => activate(confirming)}>
                Activate demo plan
              </button>
              <button className="btn btn--ghost" type="button" onClick={() => setConfirming(null)}>
                Not now
              </button>
            </div>
          </div>
        ) : null}

        <div className="plan-grid">
          <section className="plan" aria-labelledby="monthly-plan">
            <div className="plan__name" id="monthly-plan">
              <span>Monthly</span>
              <span className="mono faint">Flexible</span>
            </div>
            <div className="plan__price">
              {price(MONTHLY_CENTS)} <small>/ month</small>
            </div>
            <p className="plan__terms">
              Billed monthly in the real product. This build uses a demo checkout; no payment is taken.
            </p>
            <ul className="plan__features">
              <li>The rate comparison, after seven days</li>
              <li>One habit, two rates, one year</li>
              <li>Seven-day tests</li>
              <li>Everything in the free journal</li>
            </ul>
            {active?.plan === "monthly" ? (
              <span className="chip chip--moss">Your plan</span>
            ) : (
              <button
                className="btn btn--secondary"
                type="button"
                onClick={() => setConfirming("monthly")}
                disabled={sample || Boolean(active)}
              >
                Choose monthly
              </button>
            )}
          </section>

          <section className="plan plan--annual" aria-labelledby="annual-plan">
            <div className="plan__name" id="annual-plan">
              <span>Annual</span>
              <span className="chip chip--moss">Save $34.88</span>
            </div>
            <div className="plan__price">
              {price(YEARLY_CENTS)} <small>/ year</small>
            </div>
            <p className="plan__terms">
              One payment for a year. In the real product this renews yearly until cancelled. This build is a demo.
            </p>
            <ul className="plan__features">
              <li>The rate comparison, after seven days</li>
              <li>One habit, two rates, one year</li>
              <li>Seven-day tests</li>
              <li>Everything in the free journal</li>
            </ul>
            {active?.plan === "yearly" ? (
              <span className="chip chip--moss">Your plan</span>
            ) : (
              <button
                className="btn btn--primary"
                type="button"
                onClick={() => setConfirming("yearly")}
                disabled={sample || Boolean(active)}
              >
                Choose annual
              </button>
            )}
          </section>
        </div>

        <div className="demo-note">
          <span className="status-dot" style={{ color: "var(--sun)", marginTop: 5 }} />
          <span>
            <strong>Demo checkout.</strong> This build does not take a card, charge money, or contact a payment provider.
            Choosing a plan turns on a demo subscription so the access rules can be tried. The real product will use a
            payment provider with test mode before launch.
          </span>
        </div>

        <div className="plans-foot">
          {active ? (
            <>
              <p>
                Active until {formatShortDate(active.end.slice(0, 10))}. Cancel the demo in Settings; your writing and
                export stay free.
              </p>
              <a className="link link--quiet" href={`${base}/settings`}>
                Manage the plan in Settings
              </a>
            </>
          ) : (
            <>
              <p>
                {access.status === "trial"
                  ? `${access.trialDaysLeft} days left in the trial. No card. After it ends, your history stays readable and exportable.`
                  : "Writing, calendar, history and export stay free. The rate comparison waits until you choose a plan."}
              </p>
              <a className="link link--quiet" href={`${base}/today`}>
                Keep writing for free
              </a>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
