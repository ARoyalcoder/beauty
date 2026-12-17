import Lenis from "lenis";

/** What every effect needs to know about the current frame. */
export interface Frame {
  /** Scroll position in pixels. */
  y: number;
  /** Viewport height and width in pixels. */
  vh: number;
  vw: number;
  /** Scroll speed reported by Lenis; 0 without smooth scrolling. */
  velocity: number;
}

/**
 * A scroll-linked effect. `measure` reads layout once on load and on resize, so that
 * `update`, which runs on every scrolled frame, only writes styles from cached numbers.
 * Reading layout while scrolling is what makes scroll effects stutter.
 */
export interface Effect {
  measure?(frame: Frame): void;
  update(frame: Frame): void;
}

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
export let lenis: Lenis | null = null;

const effects: Effect[] = [];
const frame: Frame = { y: 0, vh: 0, vw: 0, velocity: 0 };

export function addEffect(effect: Effect): void {
  effects.push(effect);
}

function update(): void {
  for (const e of effects) e.update(frame);
}

function measure(): void {
  frame.vh = window.innerHeight;
  frame.vw = document.documentElement.clientWidth;
  for (const e of effects) e.measure?.(frame);
  frame.y = lenis ? lenis.scroll : window.scrollY;
  update();
}

/** Starts smooth scrolling (unless the visitor prefers reduced motion) and the effect loop. */
export function startScroll(): void {
  if (!reducedMotion) {
    lenis = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      anchors: true,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
    });
    lenis.on("scroll", (l) => {
      frame.y = l.scroll;
      frame.velocity = l.velocity;
      update();
    });
  } else {
    let queued = false;
    window.addEventListener(
      "scroll",
      () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          frame.y = window.scrollY;
          update();
        });
      },
      { passive: true },
    );
  }

  let pending = 0;
  const remeasure = () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(measure);
  };
  window.addEventListener("resize", remeasure);
  // Fonts, images and the pinned sections can all change the page height after load.
  new ResizeObserver(remeasure).observe(document.body);
  void document.fonts.ready.then(remeasure);
  measure();
}

/** Distance from the top of the page, ignoring transforms (unlike getBoundingClientRect). */
export function absTop(el: HTMLElement): number {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
