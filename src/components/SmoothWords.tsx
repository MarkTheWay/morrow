import { useLayoutEffect, useRef } from "react";

/**
 * The giant word lists on the welcome page.
 * Each word is sharpest at the middle of the viewport and softens away from it.
 * A single rAF loop lerps toward the target, so scrolling feels liquid rather
 * than stepping between two states.
 */
export function SmoothWords({ words, small = false }: { words: string[]; small?: boolean }) {
  const listRef = useRef<HTMLUListElement | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const items = Array.from(list.querySelectorAll<HTMLElement>(".vana-word"));
    if (!items.length) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    function apply(item: HTMLElement, focus: number) {
      const clamped = Math.min(1, Math.max(0, focus));
      item.style.setProperty("--word-blur", `${((1 - clamped) * 9).toFixed(2)}px`);
      item.style.setProperty("--word-alpha", (0.42 + clamped * 0.58).toFixed(3));
      item.style.setProperty("--word-lift", `${((1 - clamped) * 18).toFixed(2)}px`);
      item.style.setProperty("--word-scale", (0.975 + clamped * 0.025).toFixed(4));
    }

    if (reduce) {
      for (const item of items) apply(item, 1);
      return;
    }

    const values = Array.from({ length: items.length }, () => 0);
    let frame = 0;
    let running = false;
    let visible = true;

    function targetFor(item: HTMLElement): number {
      const rect = item.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const distance = Math.abs(center - window.innerHeight * 0.5);
      const range = Math.max(220, window.innerHeight * 0.42);
      const raw = Math.max(0, 1 - distance / range);
      // Smoothstep: a soft edge, a clear centre.
      return raw * raw * (3 - 2 * raw);
    }

    function tick() {
      let moving = false;
      for (let index = 0; index < items.length; index += 1) {
        const target = targetFor(items[index]);
        const next = values[index] + (target - values[index]) * 0.16;
        values[index] = Math.abs(target - next) < 0.001 ? target : next;
        if (Math.abs(target - values[index]) > 0.001) moving = true;
        apply(items[index], values[index]);
      }
      if (moving) {
        frame = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    function start() {
      if (!visible || running) return;
      running = true;
      frame = requestAnimationFrame(tick);
    }

    // Put the first frame in place before paint, so nothing jumps on load.
    for (let index = 0; index < items.length; index += 1) {
      values[index] = targetFor(items[index]);
      apply(items[index], values[index]);
    }
    start();

    const onScroll = () => start();
    const onResize = () => {
      for (let index = 0; index < items.length; index += 1) values[index] = targetFor(items[index]);
      start();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      },
      { rootMargin: "20% 0px 20% 0px", threshold: 0.01 },
    );
    observer.observe(list);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [words]);

  return (
    <ul ref={listRef} className={`vana-words${small ? " vana-words--small" : ""}`}>
      {words.map((word) => (
        <li className="vana-word" key={word}>
          {word}
        </li>
      ))}
    </ul>
  );
}
