import { addDaysIso, addMonthsIso, daysLeft } from "./dates";
import type { AppData, PlanId, Subscription } from "./types";
import { MONTHLY_CENTS, YEARLY_CENTS } from "./types";

export type AccessStatus = "onboarding" | "trial" | "grace" | "subscribed" | "free";

export interface Entitlement {
  status: AccessStatus;
  trialEnd: string | null;
  trialDaysLeft: number;
  graceEnd: string | null;
  canFuture: boolean;
  canTrade: boolean;
  canTest: boolean;
  label: string;
}

export function planPrice(plan: PlanId): number {
  return plan === "monthly" ? MONTHLY_CENTS : YEARLY_CENTS;
}

export function createDemoSubscription(plan: PlanId, now = new Date()): Subscription {
  const start = now.toISOString();
  const end = plan === "monthly" ? addMonthsIso(start, 1) : addMonthsIso(start, 12);
  return { plan, start, end, demo: true };
}

export function getEntitlement(data: AppData, now = new Date()): Entitlement {
  const start = data.profile.onboardingCompletedAt;
  if (!start) {
    return {
      status: "onboarding",
      trialEnd: null,
      trialDaysLeft: 0,
      graceEnd: null,
      canFuture: false,
      canTrade: false,
      canTest: false,
      label: "Not started",
    };
  }
  const trialEnd = addDaysIso(start, 7);
  const graceEnd = addDaysIso(start, 30);
  const nowIso = now.toISOString();
  const activeSub = data.subscription && data.subscription.start <= nowIso && data.subscription.end > nowIso;

  if (activeSub) {
    return {
      status: "subscribed",
      trialEnd,
      trialDaysLeft: 0,
      graceEnd,
      canFuture: true,
      canTrade: true,
      canTest: true,
      label: data.subscription!.plan === "monthly" ? "Monthly · demo" : "Yearly · demo",
    };
  }
  if (nowIso < trialEnd) {
    return {
      status: "trial",
      trialEnd,
      trialDaysLeft: daysLeft(trialEnd, now),
      graceEnd,
      canFuture: true,
      canTrade: true,
      canTest: true,
      label: "Trial",
    };
  }
  if (nowIso < graceEnd) {
    return {
      status: "grace",
      trialEnd,
      trialDaysLeft: 0,
      graceEnd,
      canFuture: true,
      canTrade: false,
      canTest: false,
      label: "First-fork grace",
    };
  }
  return {
    status: "free",
    trialEnd,
    trialDaysLeft: 0,
    graceEnd,
    canFuture: false,
    canTrade: false,
    canTest: false,
    label: "Free journal",
  };
}
