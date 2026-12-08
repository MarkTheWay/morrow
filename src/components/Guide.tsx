import { useCallback, useEffect, useRef, useState } from "react";
import { GUIDE_STEPS, hasSeenGuide, markGuideSeen } from "../lib/guide";
import { navigate, useRoute } from "../lib/route";
import { useMorrow } from "../state/store";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8;
const CARD_SPACE = 380;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function targetBox(selector: string | undefined): Box | null {
  if (!selector) return null;
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
}

/**
 * A short, keyboard-first walkthrough of the real screens. It spotlights the
 * element a step is about, explains it in plain words, and never touches the
 * journal. It opens once after onboarding and can be replayed from More.
 */
export function Guide() {
  const { data } = useMorrow();
  const route = useRoute();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const step = GUIDE_STEPS[index];

  const measure = useCallback(() => {
    const current = GUIDE_STEPS[index];
    const selector = current.target ?? current.fallbackTarget;
    let next = targetBox(selector);
    if (!next && current.fallbackTarget) next = targetBox(current.fallbackTarget);
    if (next) {
      const pad = PAD;
      next = {
        top: clamp(next.top - pad, 8, window.innerHeight),
        left: clamp(next.left - pad, 8, window.innerWidth),
        width: next.width + pad * 2,
        height: next.height + pad * 2,
      };
    }
    setBox(next);
  }, [index]);

  const close = useCallback((mark = true) => {
    if (mark) markGuideSeen();
    setOpen(false);
    window.requestAnimationFrame(() => {
      const previous = previousFocus.current;
      if (previous?.isConnected && previous !== document.body) previous.focus();
      else document.querySelector<HTMLElement>(".topnav__more")?.focus();
    });
  }, []);

  const finish = useCallback(() => {
    close();
    navigate("/today");
  }, [close]);

  useEffect(() => {
    function onOpen() {
      markGuideSeen();
      setIndex(0);
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    }
    window.addEventListener("morrow:guide", onOpen);
    return () => window.removeEventListener("morrow:guide", onOpen);
  }, []);

  useEffect(() => {
    // Only a journal with no entries is new enough to need the first-run tour.
    // A returning person can open it from More whenever they want it.
    if (
      !data.profile.onboardingCompletedAt ||
      data.entries.length > 0 ||
      route.sample ||
      route.path !== "today" ||
      hasSeenGuide()
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      markGuideSeen();
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [data.entries.length, data.profile.onboardingCompletedAt, route.path, route.sample]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Keep the page inert behind the tour: the spotlight shows a real element,
    // but a click there must not navigate away or start typing.
    const shell = document.querySelector<HTMLElement>(".app-shell");
    if (!shell) return;
    shell.setAttribute("inert", "");
    return () => {
      shell.removeAttribute("inert");
    };
  }, [open, index, route.path]);

  useEffect(() => {
    if (!open) return;
    if (step.route && route.path !== step.route) {
      navigate(step.route);
      return;
    }
    measure();
    let second = 0;
    let timer = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(measure);
      timer = window.setTimeout(measure, 160);
    });
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [open, index, route.path, step.route, measure]);

  useEffect(() => {
    if (!open) return;
    const target = GUIDE_STEPS[index].target ?? GUIDE_STEPS[index].fallbackTarget;
    if (!target) return;
    const element = document.querySelector<HTMLElement>(target);
    if (!element) return;
    if (window.matchMedia?.("(max-width: 640px)").matches) {
      // The card is a bottom sheet on a phone. Put the target in the upper
      // third so the sheet never covers the thing being explained.
      const top = element.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    } else {
      element.scrollIntoView({ block: "center", inline: "nearest" });
    }
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    window.requestAnimationFrame(() => cardRef.current?.focus());
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const card = cardRef.current;
      if (!card) return;
      const focusable = [...card.querySelectorAll<HTMLElement>("button:not([disabled])")];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!card.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!open) return null;

  const viewportWidth = typeof window === "undefined" ? 1280 : window.innerWidth;
  const cardWidth = Math.min(CARD_SPACE, viewportWidth - 32);
  const cardLeft = box
    ? clamp(box.left + box.width / 2 - cardWidth / 2, 16, Math.max(16, viewportWidth - cardWidth - 16))
    : Math.max(16, viewportWidth - cardWidth - 24);

  return (
    <div
      className="guide"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      aria-describedby="guide-body"
    >
      <div aria-hidden="true">
        {box ? (
          <>
            <div className="guide__shade" style={{ top: 0, left: 0, right: 0, height: Math.max(0, box.top) }} />
            <div
              className="guide__shade"
              style={{ top: box.top + box.height, left: 0, right: 0, bottom: 0 }}
            />
            <div className="guide__shade" style={{ top: box.top, left: 0, width: Math.max(0, box.left), height: box.height }} />
            <div
              className="guide__shade"
              style={{ top: box.top, left: box.left + box.width, right: 0, height: box.height }}
            />
            <div
              className="guide__ring"
              style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
            />
          </>
        ) : (
          <div className="guide__shade guide__shade--full" />
        )}
      </div>

      <div
        className="guide__card"
        ref={cardRef}
        tabIndex={-1}
        style={{ width: cardWidth, left: cardLeft, right: "auto" }}
      >
        <div className="guide__top">
          <span className="eyebrow">Walkthrough</span>
          <span className="mono faint">
            {index + 1} / {GUIDE_STEPS.length}
          </span>
        </div>
        <p className="sr-only" aria-live="polite">
          Step {index + 1} of {GUIDE_STEPS.length}: {step.title}
        </p>
        <h2 className="guide__title" id="guide-title">
          {step.title}
        </h2>
        <p className="guide__body" id="guide-body">
          {step.body}
        </p>

        {step.demo === "lanes" ? (
          <div className="guide__lanes" aria-hidden="true">
            <div className="guide__lane guide__lane--good">
              <span>Good</span>
              <strong>Morning walk</strong>
            </div>
            <div className="guide__lane guide__lane--bad">
              <span>Bad</span>
              <strong>Late scrolling</strong>
            </div>
          </div>
        ) : null}

        <div className="guide__progress" aria-hidden="true">
          {GUIDE_STEPS.map((item, dot) => (
            <span className={dot === index ? "is-current" : ""} key={item.id} />
          ))}
        </div>

        <div className="guide__actions">
          <button className="btn btn--ghost btn--sm" type="button" onClick={() => close()}>
            Skip
          </button>
          <div className="cluster">
            <button
              className="btn btn--secondary btn--sm"
              type="button"
              onClick={() => setIndex((current) => Math.max(0, current - 1))}
              disabled={index === 0}
            >
              Back
            </button>
            {index === GUIDE_STEPS.length - 1 ? (
              <button className="btn btn--primary btn--sm" type="button" onClick={finish}>
                Back to today
              </button>
            ) : (
              <button
                className="btn btn--primary btn--sm"
                type="button"
                onClick={() => setIndex((current) => Math.min(GUIDE_STEPS.length - 1, current + 1))}
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
