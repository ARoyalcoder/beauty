import { absTop, addEffect, clamp01, lenis, reducedMotion } from "./scroll";

const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

/** Wraps every word of `el` (keeping inner elements such as <em>) with `make`. Returns the word count. */
function splitWords(el: HTMLElement, make: (word: string, index: number) => HTMLElement): number {
  let index = 0;
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of (child.textContent ?? "").split(/(\s+)/)) {
          if (!part) continue;
          frag.append(/^\s+$/.test(part) ? " " : make(part, index++));
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
      }
    }
  };
  walk(el);
  return index;
}

/** Headings whose words rise from behind a mask when they enter. */
export function splitHeadings(): void {
  for (const el of $$("[data-split]")) {
    el.setAttribute("aria-label", (el.textContent ?? "").replace(/\s+/g, " ").trim());
    splitWords(el, (word, i) => {
      const outer = document.createElement("span");
      const inner = document.createElement("span");
      outer.className = "word";
      outer.setAttribute("aria-hidden", "true");
      inner.style.setProperty("--w", String(i));
      inner.textContent = word;
      outer.append(inner);
      return outer;
    });
  }
}

/** Hero content animates in right after the first paint. */
export function enter(): void {
  const els = $$("[data-enter]");
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    els.forEach((el) => el.classList.add("is-in"));
  };
  // Two frames let the hidden state paint first, so the entrance animates. Browsers do not run frames in a
  // background tab, so a timer shows the hero anyway.
  requestAnimationFrame(() => requestAnimationFrame(show));
  window.setTimeout(show, 250);
}

/** Everything marked data-reveal animates in once, when it scrolls into view. */
export function reveals(): void {
  for (const parent of $$("[data-stagger]")) {
    Array.from(parent.children).forEach((child, i) => (child as HTMLElement).style.setProperty("--i", String(i)));
  }
  // A frame starts fully clipped, and Chrome measures the clipped (empty) box, so its parent is watched instead.
  const watched = new Map<Element, Element[]>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        watched.get(e.target)?.forEach((el) => el.classList.add("is-in"));
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  for (const el of $$("[data-reveal]")) {
    const target = el.dataset.reveal === "frame" && el.parentElement ? el.parentElement : el;
    watched.set(target, [...(watched.get(target) ?? []), el]);
    io.observe(target);
  }
}

/** Photos fade in over their blurred preview once decoded. */
export function media(): void {
  for (const img of $$<HTMLImageElement>(".media img")) {
    const box = img.closest(".media");
    if (!box) continue;
    const done = () => box.classList.add("is-loaded");
    if (img.complete && img.naturalWidth > 0) done();
    else {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    }
  }
}

/** CSS animations (marquee, feature cards) only run while on screen. */
export function playWhenVisible(): void {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle("is-playing", e.isIntersecting);
  });
  $$("[data-marquee], .bento").forEach((el) => io.observe(el));
}

/** The marquee speeds up with scroll speed and follows the scroll direction. */
export function marquee(): void {
  const anim = document.querySelector(".marquee-track")?.getAnimations()[0];
  if (!anim || reducedMotion) return;
  let dir = 1;
  let rate = 1;
  addEffect({
    update({ velocity }) {
      if (Math.abs(velocity) > 0.1) dir = Math.sign(velocity);
      const next = dir * (1 + Math.min(Math.abs(velocity) * 0.12, 4));
      if (Math.abs(next - rate) < 0.02) return;
      rate = next;
      anim.playbackRate = rate;
    },
  });
}

/** Elements drift at their own speed: data-parallax="0.12". */
export function parallax(): void {
  if (reducedMotion) return;
  const items = $$("[data-parallax]").map((el) => ({ el, speed: Number(el.dataset.parallax) || 0, center: 0, h: 0 }));
  addEffect({
    measure() {
      for (const it of items) {
        it.h = it.el.offsetHeight;
        it.center = absTop(it.el) + it.h / 2;
      }
    },
    update({ y, vh }) {
      for (const it of items) {
        const d = it.center - (y + vh / 2);
        if (Math.abs(d) > vh + it.h) continue;
        it.el.style.transform = `translate3d(0, ${(-d * it.speed).toFixed(1)}px, 0)`;
      }
    },
  });
}

/** The photo inside a frame moves a little slower than the frame (data-depth). */
export function depth(): void {
  if (reducedMotion) return;
  const items = $$("[data-depth]").map((el) => ({ el, top: 0, h: 0 }));
  addEffect({
    measure() {
      for (const it of items) {
        it.top = absTop(it.el);
        it.h = it.el.offsetHeight;
      }
    },
    update({ y, vh }) {
      for (const it of items) {
        const p = (it.top + it.h / 2 - (y + vh / 2)) / (vh / 2 + it.h / 2);
        if (p < -1.2 || p > 1.2) continue;
        it.el.style.setProperty("--py", `${(p * 5).toFixed(2)}%`);
      }
    },
  });
}

/** The statement's words light up one by one while it scrolls past. */
export function statement(): void {
  const el = document.querySelector<HTMLElement>("[data-scrub-words]");
  if (!el) return;
  const n = splitWords(el, (word, i) => {
    const s = document.createElement("span");
    s.className = "sw";
    s.style.setProperty("--i", String(i));
    s.textContent = word;
    return s;
  });
  el.style.setProperty("--n", String(n));
  let top = 0;
  let h = 0;
  let last = -1;
  addEffect({
    measure() {
      top = absTop(el);
      h = el.offsetHeight;
    },
    update({ y, vh }) {
      const p = clamp01((y + vh * 0.85 - top) / (h + vh * 0.4));
      if (p === last) return;
      last = p;
      el.style.setProperty("--p", p.toFixed(4));
    },
  });
}

/** Pinned tour: the phone changes screen as each chapter's turn comes. */
export function tour(): void {
  const sec = document.querySelector<HTMLElement>("[data-tour]");
  if (!sec) return;
  const steps = $$(".tour-step", sec);
  const screens = $$(".screen", sec);
  const n = steps.length;
  let top = 0;
  let dist = 1;
  let active = -1;
  let last = -1;
  const show = (i: number) => {
    if (i === active) return;
    active = i;
    steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
    screens.forEach((s, k) => {
      s.classList.toggle("is-active", k === i);
      s.classList.toggle("is-past", k < i);
    });
  };
  show(0);
  addEffect({
    measure({ vh }) {
      top = absTop(sec);
      dist = Math.max(1, sec.offsetHeight - vh);
      last = -1;
    },
    update({ y }) {
      const p = clamp01((y - top) / dist);
      if (p === last) return;
      last = p;
      sec.style.setProperty("--p", p.toFixed(4));
      show(Math.min(n - 1, Math.floor(p * n)));
    },
  });
}

/** Services slide sideways while the section is pinned (wide screens); swipe on phones. */
export function services(): void {
  const sec = document.querySelector<HTMLElement>("[data-hscroll]");
  const track = sec?.querySelector<HTMLElement>("[data-htrack]");
  if (!sec || !track) return;
  const viewport = track.parentElement as HTMLElement;
  const count = sec.querySelector<HTMLElement>("[data-hcount]");
  const cards = $$(".svc", track);
  const photos = cards.map((c) => c.querySelector<HTMLElement>(".svc-media"));
  const wide = matchMedia("(min-width: 900px)");
  let pinned = false;
  let top = 0;
  let dist = 0;
  let lefts: number[] = [];
  let cardW = 0;
  let last = -1;
  let shown = 0;

  const setCount = (i: number) => {
    if (!count || i === shown) return;
    shown = i;
    count.textContent = String(i + 1).padStart(2, "0");
  };

  // Phones: native swipe, the counter follows the card nearest the middle.
  viewport.addEventListener(
    "scroll",
    () => {
      if (pinned) return;
      const mid = viewport.scrollLeft + viewport.clientWidth / 2;
      let best = 0;
      cards.forEach((c, i) => {
        if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)) best = i;
      });
      setCount(best);
    },
    { passive: true },
  );

  addEffect({
    measure({ vw, vh }) {
      sec.classList.toggle("is-pinned", wide.matches);
      pinned = wide.matches;
      if (!pinned) {
        sec.style.height = "";
        track.style.transform = "";
        return;
      }
      dist = Math.max(0, track.offsetWidth - vw);
      sec.style.height = `${Math.round(dist + vh)}px`;
      top = absTop(sec);
      lefts = cards.map((c) => c.offsetLeft);
      cardW = cards[0]?.offsetWidth ?? 0;
      last = -1;
    },
    update({ y, vw }) {
      if (!pinned) return;
      const p = clamp01((y - top) / Math.max(1, dist));
      if (p === last) return;
      last = p;
      const x = -p * dist;
      track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      let best = 0;
      let bestD = Infinity;
      cards.forEach((_, i) => {
        const offset = lefts[i] + cardW / 2 + x - vw / 2;
        if (!reducedMotion) photos[i]?.style.setProperty("--sx", `${((-offset / vw) * 9).toFixed(2)}%`);
        if (Math.abs(offset) < bestD) {
          bestD = Math.abs(offset);
          best = i;
        }
      });
      setCount(best);
    },
  });
}

/** How it works: the line fills and each step lights up as you read down. */
export function steps(): void {
  const list = document.querySelector<HTMLElement>("[data-steps]");
  if (!list) return;
  const items = $$(":scope > li", list);
  let top = 0;
  let h = 1;
  let marks: number[] = [];
  let last = -1;
  addEffect({
    measure() {
      top = absTop(list);
      h = Math.max(1, list.offsetHeight);
      marks = items.map((li) => (li.offsetTop + 24) / h);
      last = -1;
    },
    update({ y, vh }) {
      const p = clamp01((y + vh * 0.6 - top) / h);
      if (p === last) return;
      last = p;
      list.style.setProperty("--p", p.toFixed(4));
      items.forEach((li, i) => li.classList.toggle("is-lit", p >= marks[i]));
    },
  });
}

/** The studio photo grows from a framed picture to the full screen. */
export function band(): void {
  const sec = document.querySelector<HTMLElement>("[data-expand]");
  if (!sec || reducedMotion) return;
  let top = 0;
  let h = 0;
  let last = -1;
  addEffect({
    measure() {
      top = absTop(sec);
      h = sec.offsetHeight;
      last = -1;
    },
    update({ y, vh }) {
      const start = top - vh * 0.5;
      const end = top + (h - vh) * 0.65;
      const t = clamp01((y - start) / (end - start));
      const e = t * t * (3 - 2 * t); // smoothstep
      if (e === last) return;
      last = e;
      sec.style.setProperty("--e", e.toFixed(4));
    },
  });
}

/** Numbers count up when they come into view. */
export function counters(): void {
  if (reducedMotion) return;
  for (const el of $$("[data-count]")) {
    const target = Number(el.dataset.count) || 0;
    el.textContent = "0";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const k = clamp01((now - start) / 1400);
          el.textContent = String(Math.round((1 - (1 - k) ** 4) * target));
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
  }
}

/** Reading progress bar, glass header after the hero, and the header hiding while scrolling down. */
export function chrome(): void {
  const bar = document.querySelector<HTMLElement>("[data-progress]");
  const nav = document.querySelector<HTMLElement>("[data-nav]");
  let max = 1;
  let lastY = 0;
  addEffect({
    measure({ vh }) {
      max = Math.max(1, document.documentElement.scrollHeight - vh);
    },
    update({ y }) {
      if (bar) bar.style.transform = `scaleX(${clamp01(y / max).toFixed(4)})`;
      if (nav) {
        nav.classList.toggle("is-scrolled", y > 24);
        const delta = y - lastY;
        if (document.body.classList.contains("menu-open") || y < 240 || delta < -0.5) nav.classList.remove("is-hidden");
        else if (delta > 0.5) nav.classList.add("is-hidden");
      }
      lastY = y;
    },
  });

  // Highlight the header link of the section in the middle of the screen.
  const links = $$<HTMLAnchorElement>(".nav-links a");
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.classList.remove("is-current"));
        byId.get(e.target.id)?.classList.add("is-current");
      }
    },
    { rootMargin: "-45% 0px -54% 0px" },
  );
  $$("main > section[id]").forEach((s) => io.observe(s));
}

/** Mobile menu. */
export function menu(): void {
  const btn = document.querySelector<HTMLButtonElement>("[data-menu-btn]");
  const panel = document.querySelector<HTMLElement>("[data-menu]");
  if (!btn || !panel) return;
  $$("a", panel).forEach((a, i) => a.style.setProperty("--i", String(i)));
  let closing = 0;
  const set = (open: boolean) => {
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-open", open);
    window.clearTimeout(closing);
    if (open) {
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add("is-open"));
      lenis?.stop();
    } else {
      panel.classList.remove("is-open");
      lenis?.start();
      closing = window.setTimeout(() => (panel.hidden = true), 400);
    }
  };
  btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
  // Runs before Lenis's own anchor handler (on window), so scrolling is back on when it scrolls.
  panel.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) set(false);
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      set(false);
      btn.focus();
    }
  });
}

/** Buttons lean toward the pointer; feature cards tilt and light up under it. Mouse only. */
export function pointer(): void {
  if (reducedMotion || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  for (const el of $$("[data-magnetic]")) {
    let x = 0;
    let y = 0;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      x = (e.clientX - (r.left - x + r.width / 2)) * 0.28;
      y = (e.clientY - (r.top - y + r.height / 2)) * 0.4;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
    el.addEventListener("pointerleave", () => {
      x = 0;
      y = 0;
      el.style.transform = "";
    });
  }

  for (const el of $$("[data-tilt]")) {
    const strength = el.offsetWidth > 500 ? 0.5 : 1;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      el.style.setProperty("--rx", `${((0.5 - py) * 6 * strength).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((px - 0.5) * 8 * strength).toFixed(2)}deg`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  }
}
