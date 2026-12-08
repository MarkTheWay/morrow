import { useEffect, useRef } from "react";

/**
 * A full-bleed photo band whose image drifts gently against the page.
 * The drift is lerped in a single rAF loop, so it never snaps to scroll ticks.
 */
export function ParallaxPhoto({
  tone,
  label,
  strength = 42,
}: {
  tone: "ember" | "violet";
  label: string;
  strength?: number;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const image = section?.querySelector<HTMLImageElement>("img");
    if (!section || !image) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const band: HTMLElement = section;
    const photo: HTMLImageElement = image;

    let frame = 0;
    let current = 0;
    let target = 0;
    let running = false;

    function tick() {
      current += (target - current) * 0.12;
      photo.style.transform = `translate3d(0, ${current.toFixed(2)}px, 0) scale(1.06)`;
      if (Math.abs(target - current) > 0.08) {
        frame = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    function update() {
      const rect = band.getBoundingClientRect();
      const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      target = (progress - 0.5) * strength;
      if (!running) {
        running = true;
        frame = requestAnimationFrame(tick);
      }
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [strength]);

  return (
    <section ref={sectionRef} className={`vana-photo vana-photo--${tone}`} aria-label={label}>
      <img src="/images/morrow-horizon.jpg" alt="" />
      <span className="vana-photo__credit">Photograph · Unsplash</span>
    </section>
  );
}
