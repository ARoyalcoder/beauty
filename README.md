# Dreamy Look product page

One fast, animated page that explains the Dreamy Look app's features with the real photos and app
screenshots. Static HTML, CSS and a little TypeScript, built with Vite. No framework runtime.

Needs Node 20.19+ or 22.12+ and [pnpm](https://pnpm.io) (npm works too).

```bash
pnpm install
pnpm dev        # http://localhost:3200
pnpm build      # static site in dist/, host it anywhere (Netlify, Vercel, GitHub Pages, any web server)
pnpm preview    # serve the built site locally
```

Inside the Dreamy Look monorepo this folder is `apps/frontend2`; there you can also run
`pnpm dev:frontend2` and `pnpm build:frontend2` from the repo root.

## What makes it fast

- About 31 KB gzipped for HTML, CSS and JS together (JS 9.6 KB, including Lenis).
- Photos are AVIF with a WebP fallback, in 2–3 widths each, chosen by the browser through `srcset`.
  The hero photo is preloaded; everything else loads lazily.
- Every photo shows a 24 px blurred preview (inlined in CSS) until it has loaded.
- Width and height are set on every image, so nothing jumps while loading.
- Fonts are Latin subsets (about 20 KB each instead of 190 KB).
- Animations only move `transform` and `opacity`. Scroll effects read layout once (on load and resize),
  never while scrolling.

## Motion

- Smooth scrolling with [Lenis](https://github.com/darkroomengineering/lenis).
- Hero words rise from a mask; photos reveal like a curtain; photos drift inside their frames.
- A pinned phone tour switches app screens as you scroll; services slide sideways while pinned
  (a swipe carousel on phones); the studio photo grows to full screen.
- The marquee follows scroll speed and direction; cards tilt and light up under the mouse.
- Visitors who turn on reduced motion get no smooth scrolling and no animation.

## Files

| Path | What |
|---|---|
| `index.html` | All page content. `<img data-pic="name">` is expanded into a full `<picture>` by the plugin in `vite.config.ts` |
| `src/styles.css` | Design tokens (the app's palette), layout and every animation |
| `src/scroll.ts` | Lenis and the measure/update loop for scroll effects |
| `src/effects.ts` | Each effect: reveals, tour, services, steps, photo band, parallax, menu |
| `scripts/build-assets.mjs` | Makes `public/img`, `public/fonts` and `src/generated` from the website's source photos and fonts |

## Changing a photo

The source photos, screenshots and fonts live in the monorepo's `apps/website`. Replace the image in
`apps/website/public/images/`, then run `pnpm assets` in this folder. Outside the monorepo, tell the script
where that folder is: `WEBSITE_DIR=path/to/apps/website pnpm assets`.
The generated files are committed, so `dev` and `build` do not need this step.

## Facts on the page

Every claim comes from the app code: guest browsing, one-time code at booking, distance-first search,
date search, QR artist cards, home or saloon service, English and Hindi, the 10% booking fee and its
refund rules, artist review before listing, and the first free month with monthly, 6-month or yearly plans.
The download button says "Coming soon" until the Google Play listing is live.
