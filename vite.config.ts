import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

/** Real size of every source image, written by `pnpm assets`. Read again on every page load, so a running dev server sees new images. */
const readDims = (): Record<string, { width: number; height: number }> =>
  JSON.parse(readFileSync(new URL("./src/generated/images.json", import.meta.url), "utf8"));

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/**
 * Email, phone, WhatsApp and address come from contact.config.json, and only the ones filled in are shown.
 * Nothing is made up: with the file empty, the page sends people to Help & Support in the app.
 */
function contactDetails(): string {
  const c: Record<string, string> = JSON.parse(readFileSync(new URL("./contact.config.json", import.meta.url), "utf8"));
  const rows: string[] = [];
  const row = (label: string, inner: string) => rows.push(`<li><span>${label}</span>${inner}</li>`);
  if (c.email?.trim()) row("Email", `<a href="mailto:${esc(c.email.trim())}">${esc(c.email.trim())}</a>`);
  if (c.phone?.trim()) row("Phone", `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone.trim())}</a>`);
  if (c.whatsapp?.trim()) row("WhatsApp", `<a href="https://wa.me/${esc(c.whatsapp.replace(/\D/g, ""))}" rel="noopener">Chat on WhatsApp</a>`);
  if (c.address?.trim()) row("Address", esc(c.address.trim()));
  if (!rows.length) {
    return `<p class="contact-note">Support details (WhatsApp and phone) are shown inside the app, under <b>Help &amp; Support</b>.</p>`;
  }
  return `<ul class="contact-list">${rows.join("")}</ul>`;
}

function widths(name: string): number[] {
  const re = new RegExp(`^${name}-(\\d+)\\.avif$`);
  return readdirSync(new URL("./public/img/", import.meta.url))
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
    transformIndexHtml(source, ctx) {
      const dims = readDims();
      // <!--include:name--> pulls in partials/name.html (the header, nav and footer the legal pages share).
      const here = (ctx.path ?? "").replace(/index\.html$/, "");
      const html = source
        .replace(/<!--include:([\w-]+)-->/g, (_m, name: string) => {
          const part = readFileSync(new URL(`./partials/${name}.html`, import.meta.url), "utf8");
          // The link to the page being shown is marked as current
          return name === "legal-nav" ? part.replace(`<a href="${here}">`, `<a href="${here}" aria-current="page">`) : part;
        })
        .replace("<!--contact-details-->", contactDetails());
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
    // The home page plus the four legal pages, each at its own clean address (/privacy/, /terms/ ...)
    rollupOptions: {
      input: Object.fromEntries(
        ["index", "contact/index", "privacy/index", "terms/index", "refund-policy/index", "delete-account/index"].map((p) => [
          p.replace("/index", ""),
          fileURLToPath(new URL(`./${p}.html`, import.meta.url)),
        ]),
      ),
    },
  },
});
