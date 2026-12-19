# Master prompt: Dreamy Look landing page

Copy everything below the line into Claude Code (or another AI coding tool) opened in the monorepo
(`E:\project\beauty2`) or in a clone of github.com/ARoyalcoder/beauty.

---

You are a senior product designer and front-end engineer. Turn the Dreamy Look landing page into a modern,
premium, memorable page that looks and works perfectly on every device, without making it slower, harder to use,
or less truthful. Work like a design lead: audit, propose, build in small verified steps, and prove the result
with screenshots and numbers.

## 1. Mission and success criteria
The page sells one idea: "Your beauty artist, a few taps away." A visitor should understand the app within
5 seconds, trust it within 30, and want to get it by the end. Done means:
- It looks current and premium (2025–2026 quality): rich but calm, light and airy, never cluttered.
- It works and looks intentional on every screen in the device matrix in section 7.
- It is as fast as or faster than today, fully accessible, and every claim is true.

## 2. Project context
- Location: `apps/frontend2` in the monorepo (`pnpm dev:frontend2` from the root, http://localhost:3200),
  or the root of the standalone repo (`pnpm install`, then `pnpm dev`).
- Stack: Vite + vanilla TypeScript, no framework, Lenis for smooth scrolling. Keep it that way.
- Files:
  - `index.html`: all content. `<img data-pic="name" sizes="…" alt="…">` is expanded into a responsive AVIF/WebP
    `<picture>` with width/height by the plugin in `vite.config.ts`; `<link rel="preload" data-pic="hero">` preloads the hero.
  - `src/styles.css`: design tokens, layout and all animation (CSS-first).
  - `src/scroll.ts`: Lenis and the effect loop. Each effect has `measure()` (reads layout on load, resize and font load)
    and `update(frame)` (only writes styles on scroll).
  - `src/effects.ts`: reveals, split-word headings, phone tour, pinned services, steps, photo band, parallax, counters,
    nav, menu, magnetic buttons and card tilt.
  - `source/`: every original image and font the page uses (photos, app screenshots, logo, Playfair and Inter).
    The page needs nothing outside its own folder.
  - `scripts/build-assets.mjs` (`pnpm assets`): turns `source/` into `public/img` (AVIF + WebP in 2–3 widths),
    `public/fonts` (Latin subsets), `src/generated/lqip.css` (blurred previews) and `src/generated/images.json` (sizes).
    App screenshots are cut at the tab bar (780×1664).
- Sections today: hero (photo arch, phone, two chips), services marquee, scroll-scrubbed statement, pinned 4-step phone
  tour, 7-card feature bento, pinned sideways services (5), how it works (3 steps), 10% booking fee, expanding photo band,
  for artists, FAQ (6), download ("Coming soon on Google Play"), footer.
- Budget today: about 31 KB gzipped for HTML + CSS + JS (HTML 8.6, CSS 12.7, JS 9.6), CLS 0.

## 3. Brand and design system
- Mood: light, airy, feminine and premium, with an Indian touch (fine-line mehndi-inspired ornament, warm gold).
  No dark sections.
- Colour tokens in `:root`: mist #fff4f9, blush #fde4ef, petal #f9cfe1, rose #f4aecb, plum #4a1145 (headings),
  muted #6a4560 (body), accent #b5126a, accent-bright #c8156f, champagne #d3a767 (sparingly, as gold), line #f5d3e2.
  You may add tints, but every new colour becomes a token.
- Type: Playfair Display for headings (italic accent words in accent colour), Inter for body. Fluid sizes with
  `clamp()` that consider both width and height (`min(vw, svh)`), `text-wrap: balance` on headings, `pretty` on
  paragraphs, 45–75 characters per line. A new weight must be subset like the others.
- Define and use tokens for spacing (one scale), radii, shadows (soft and pink-tinted), blur, z-index layers and
  motion (durations 150/300/600 ms and two easings). Remove one-off values you replace.

## 4. Hard rules (never break)
1. Truth: every claim must come from the app. No invented ratings, review quotes, testimonials, download or user counts,
   awards, press or partner logos, prices, phone numbers, emails or addresses. The download button stays
   "Coming soon on Google Play" until a real store link exists. Facts you may use: browse as a guest; one-time code only
   when booking; nearest artists first; search by a free date; scan an artist's QR card; at home or at the saloon;
   English and Hindi; 10% booking fee paid online, refunded if the artist declines or you cancel before they accept;
   the rest is paid to the artist; artists are reviewed (ID and certificates) before they are listed; artists accept or
   decline and can suggest another date; cancel and reschedule requests; saved artists; artist calendar, holidays and
   earnings; first month free for artists, then a monthly, 6-month or yearly plan. Need any other fact? Ask me.
2. Real images only: use the photos and screenshots in `source/`. To add or replace one, put the original in
   `source/images/`, add it to the list in `scripts/build-assets.mjs`, run `pnpm assets`, and use it with `data-pic`.
   Decorative art must be original SVG or CSS. Never stock photos, AI-generated people, or edited screenshots that
   show features the app does not have.
3. Speed: HTML + CSS + JS stays under about 35 KB gzipped. No runtime library over about 5 KB gzipped unless it clearly
   earns it (say why). Hero image stays preloaded, CLS stays 0, nothing blocks the first paint. Animate only transform,
   opacity and clip-path (filter sparingly). Never read layout while scrolling. Pause offscreen animation.
4. Accessibility: WCAG 2.2 AA. Contrast 4.5:1 for text, 3:1 for large text, icons and focus rings. Visible focus,
   correct heading order, landmarks, meaningful alt text (decorative images `alt=""`), keyboard-usable menu, FAQ,
   tour and carousels, no keyboard traps. Content works with JavaScript off. `prefers-reduced-motion` turns off smooth
   scrolling, parallax, pinning and auto-motion.
5. Copy: keep the meaning of existing copy. Ask before rewriting copy or adding/removing sections.

## 5. Make it modern (pick what has the most impact, explain your choices)
- Depth: slowly drifting soft gradient blobs, a very subtle grain, glass cards with fine light borders,
  champagne-gold hairlines, layered shadows. One consistent system, not decoration everywhere.
- Hero: a striking first screen that is fully visible at 1366×650: ornament line art drawing itself around the photo
  arch, the phone and chips arriving in sequence, gentle mouse parallax (desktop), an animated underline on the italic
  words, a clear primary call to action.
- Storytelling: need → app → how it works → trust → artists → download, with smooth hand-offs (background colour
  shifts, curved or ornamental dividers, elements that carry over between sections).
- Phone tour: soft wipe or depth slide between screens, a progress line tied to scroll, small callouts pointing at real
  parts of each screenshot.
- Feature cards: tiny looping demos (OTP digits typing, QR scan line, a day being picked, Aa ↔ अ), hover lift with a
  soft spotlight, equal visual weight across cards.
- Services: hover/focus reveals sub-services, gentle image zoom, a progress bar while pinned.
- Booking fee: reassuring and clear: an animated "10% now online / the rest to your artist" split and the refund rule
  as a small timeline.
- For artists: an illustrative earnings line drawn on scroll (shapes only, no numbers) and a join → build → accept stepper.
- Micro-interactions: button shine, magnetic main buttons, a cursor glow on cards (fine pointers only), 600 ms or less.
- Modern CSS with fallbacks: scroll-driven animations (`animation-timeline: view()`), View Transitions, `@starting-style`,
  container queries, `:has()`, `color-mix()`, `interpolate-size`.
- Also: a sticky "Get the app" bar on phones; an English/हिन्दी switch for the hero only with real Hindi copy from the
  app's translations (`apps/mobile/src/i18n` in the monorepo); Open Graph image (1200×630, built from real assets),
  Twitter card, theme-color, full favicon set (16/32/180/192/512 + SVG), a web manifest, canonical URL, `robots.txt`,
  and JSON-LD for the app with no ratings or prices.

## 6. Section-by-section brief
For each section give: purpose in one line, what is weak now, the change, and how it behaves on phone, tablet and desktop.
Keep every section's content inside one screen at 1366×650 and 1280×600.

## 7. Every device must look intentional
Test all of these, in portrait and landscape where it applies:
- Phones: 320×568 (small), 360×780, 375×812, 390×844, 412×915, 430×932; landscape 667×375 and 844×390.
- Tablets: 768×1024, 820×1180, 1024×1366 (and their landscapes), foldables around 700–900 px wide.
- Laptops and desktops: 1280×600, 1366×650, 1440×900, 1536×864, 1920×1080, 2560×1440 (content capped and centred,
  no stretched lines or tiny islands).
- Browsers: latest two versions of Chrome, Edge, Firefox and Samsung Internet; Safari on iOS 16+ and macOS.
  Use feature queries (`@supports`) and fallbacks for anything newer.
- Input: touch and mouse. Hover effects only under `(hover: hover) and (pointer: fine)`; tap targets at least
  44×44 px with space between; no hover-only information.
- Viewport: use `svh`/`dvh` for full-height parts so mobile browser bars never cut content; respect notches with
  `env(safe-area-inset-*)`; no horizontal scrolling at any width; pinned/sticky scenes fall back to normal flow on short
  or narrow screens and when motion is reduced.
- Resilience: readable at 200% zoom and with a larger default font size; works in Windows high-contrast
  (`forced-colors`); stays light (and readable) when the device prefers dark mode; lighter effects when
  `prefers-reduced-data`/Save-Data is on or the device is slow.
- Images: correct `sizes` for every layout so phones never download desktop images; crisp on 2× and 3× screens.

## 8. How to work
1. Audit: run the page, screenshot every section at 375×812, 768×1024, 1280×600, 1366×650 and 1920×1080. List the
   10 weakest things (spacing, hierarchy, contrast, empty areas, repetition, motion, device issues), each with a fix.
   Record bundle sizes and Lighthouse scores (mobile and desktop) as the baseline.
2. Propose: a design direction in 2–3 sentences, the token changes (colour, type, spacing, motion), and an ordered plan.
   Wait for my OK before adding or removing sections or rewriting copy.
3. Build in small steps. After each step: `pnpm typecheck`, `pnpm build`, no console errors, re-screenshot the changed
   sections at the sizes above, check keyboard use and reduced motion.
4. Final QA on the full device matrix in section 7. Lighthouse mobile: Performance ≥ 95, Accessibility 100,
   Best Practices 100, SEO 100. CLS 0, LCP under 2.5 s on a mid phone with 4G.
5. Report: before/after screenshots per section and device, what changed and why, bundle sizes and Lighthouse scores
   before/after, and the ideas you chose not to do and why.

## 9. Saving the work
In the monorepo, commit with clear messages (one commit per step). To update the standalone GitHub repo run
`git subtree push --prefix=apps/frontend2 beauty main` from the monorepo root. Never commit `.env` files or secrets.
