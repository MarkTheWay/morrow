import { describe, expect, it } from "vitest";
import { addDaysIso, addMonthsIso } from "../../src/lib/dates";
import { createDemoSubscription, getEntitlement, planPrice } from "../../src/lib/entitlement";
import { MONTHLY_CENTS, YEARLY_CENTS } from "../../src/lib/types";
import { appData } from "../helpers";

const NOW = new Date("2026-12-03T12:00:00.000Z");

function withProfile(patch: Record<string, unknown>) {
  const data = appData();
  return { ...data, profile: { ...data.profile, ...patch } };
}

describe("getEntitlement", () => {
  it("is not started before onboarding finishes", () => {
    const access = getEntitlement(appData(), NOW);
    expect(access.status).toBe("onboarding");
    expect(access.canFuture).toBe(false);
  });

  it("starts a seven-day trial at sign-up with no card", () => {
    const access = getEntitlement(withProfile({ onboardingCompletedAt: addDaysIso(NOW.toISOString(), -2) }), NOW);
    expect(access.status).toBe("trial");
    expect(access.trialDaysLeft).toBe(5);
    expect(access.canFuture).toBe(true);
    expect(access.canTrade).toBe(true);
  });

  it("ends the trial exactly seven days after sign-up", () => {
    const trialEnd = addDaysIso(NOW.toISOString(), 0);
    const justInside = getEntitlement(withProfile({ onboardingCompletedAt: addDaysIso(trialEnd, -7) }), new Date(new Date(trialEnd).getTime() - 1));
    expect(justInside.status).toBe("trial");
    const atEnd = getEntitlement(withProfile({ onboardingCompletedAt: addDaysIso(trialEnd, -7) }), new Date(trialEnd));
    expect(atEnd.status).toBe("grace");
  });

  it("keeps the fork open through the first-fork grace", () => {
    const access = getEntitlement(withProfile({ onboardingCompletedAt: addDaysIso(NOW.toISOString(), -10) }), NOW);
    expect(access.status).toBe("grace");
    expect(access.canFuture).toBe(true);
    expect(access.canTrade).toBe(false);
  });

  it("closes the grace period at 30 days", () => {
    const access = getEntitlement(withProfile({ onboardingCompletedAt: addDaysIso(NOW.toISOString(), -31) }), NOW);
    expect(access.status).toBe("free");
    expect(access.canFuture).toBe(false);
  });

  it("opens everything for an active subscription", () => {
    const data = withProfile({ onboardingCompletedAt: addDaysIso(NOW.toISOString(), -40) });
    const access = getEntitlement(
      { ...data, subscription: createDemoSubscription("monthly", NOW) },
      new Date("2026-12-10T12:00:00.000Z"),
    );
    expect(access.status).toBe("subscribed");
    expect(access.canFuture).toBe(true);
    expect(access.canTrade).toBe(true);
    expect(access.canTest).toBe(true);
  });

  it("does not treat an ended subscription as active", () => {
    const data = withProfile({ onboardingCompletedAt: addDaysIso(NOW.toISOString(), -40) });
    const subscription = createDemoSubscription("monthly", NOW);
    const access = getEntitlement({ ...data, subscription }, new Date(subscription.end));
    expect(access.status).toBe("free");
  });
});

describe("plan pricing", () => {
  it("uses the stated monthly and annual prices", () => {
    expect(planPrice("monthly")).toBe(MONTHLY_CENTS);
    expect(planPrice("yearly")).toBe(YEARLY_CENTS);
    expect(YEARLY_CENTS).toBeLessThan(MONTHLY_CENTS * 12);
  });

  it("creates a monthly demo that ends one month later", () => {
    const sub = createDemoSubscription("monthly", NOW);
    expect(sub.demo).toBe(true);
    expect(sub.end).toBe(addMonthsIso(NOW.toISOString(), 1));
  });
});
