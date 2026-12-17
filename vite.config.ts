import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

/** Real size of every source image, written by `pnpm assets`. */
const dims: Record<string, { width: number; height: number }> = JSON.parse(
  readFileSync(new URL("./src/generated/images.json", import.meta.url), "utf8"),
);
const files = readdirSync(new URL("./public/img/", import.meta.url));

function widths(name: string): number[] {
  const re = new RegExp(`^${name}-(\\d+)\\.avif$`);
  return files
    .map((f) => re.exec(f)?.[1])
    .filter((w): w is string => Boolean(w))
    .map(Number)
    .sort((a, b) => a - b);
}

/**
 * Lets index.html stay readable: `<img data-pic="hero" sizes="…" alt="…">` becomes a
 * `<picture>` with AVIF and WebP sources in every generated width, the real width and
 * height (no layout shift), lazy loading and async decoding.
 * `<link rel="preload" data-pic="hero" imagesizes="…">` becomes an AVIF preload.
 */
function pictures(): Plugin {
  let base = "/";
  const srcset = (name: string, ext: string) =>
    widths(name).map((w) => `${base}img/${name}-${w}.${ext} ${w}w`).join(", ");

  return {
    name: "dreamy-pictures",
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml(html) {
      return html
        .replace(/<link\s+rel="preload"\s+data-pic="([\w-]+)"([^>]*)>/g, (_m, name: string, rest: string) =>
          `<link rel="preload" as="image" type="image/avif" imagesrcset="${srcset(name, "avif")}"${rest}>`,
        )
        .replace(/<img\s+data-pic="([\w-]+)"([^>]*)>/g, (_m, name: string, rest: string) => {
          const d = dims[name];
          const list = widths(name);
          if (!d || list.length === 0) throw new Error(`No generated image "${name}". Run pnpm assets.`);
          const sizes = /\bsizes="([^"]*)"/.exec(rest)?.[1] ?? "100vw";
          const fallback = list[Math.min(1, list.length - 1)];
          const loading = /\bloading=/.test(rest) ? "" : ' loading="lazy"';
          return (
            `<picture><source type="image/avif" srcset="${srcset(name, "avif")}" sizes="${sizes}">` +
            `<img src="${base}img/${name}-${fallback}.webp" srcset="${srcset(name, "webp")}"` +
            ` width="${d.width}" height="${d.height}" decoding="async"${loading}${rest}></picture>`
          );
        });
    },
  };
}

export default defineConfig({
  plugins: [pictures()],
  build: {
    target: "es2022",
    cssMinify: true,
    assetsInlineLimit: 0,
  },
});
