/**
 * Turns the real Dreamy Look photos, app screenshots, logo and fonts in source/ (kept in this
 * folder, so the page needs nothing outside it) into small, responsive files for this page:
 *   public/img/<name>-<width>.avif|webp   responsive photo sizes
 *   public/fonts/*.woff2                  Latin subsets of the brand fonts
 *   src/generated/lqip.css                tiny blurred previews shown while photos load
 *   src/generated/images.json             real width and height of every source image
 *
 * Run with `pnpm assets` after changing a source image. Output is committed, so a normal
 * `pnpm dev` or `pnpm build` does not need it. To change a photo, replace it in source/images
 * (same name) and run `pnpm assets`.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import subsetFont from "subset-font";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source = path.join(root, "source");
const imgOut = path.join(root, "public", "img");
const fontOut = path.join(root, "public", "fonts");
const genOut = path.join(root, "src", "generated");

/** Source file, output name and the widths the page asks for. */
const images = [
  ["images/hero.jpg", "hero", [480, 760, 1200]],
  ["images/about.jpg", "about", [480, 760, 1200]],
  ["images/artists.jpg", "artists", [480, 760, 1200]],
  ["images/about-wide.jpg", "studio", [640, 1024, 1600]],
  ["images/service-makeup.jpg", "service-makeup", [480, 800, 1200]],
  ["images/service-hair.jpg", "service-hair", [480, 800, 1200]],
  ["images/service-skincare.jpg", "service-skincare", [480, 800, 1200]],
  ["images/service-nails.jpg", "service-nails", [480, 800, 1200]],
  ["images/service-mehndi.jpg", "service-mehndi", [480, 800, 1200]],
  ["images/screen-home.webp", "screen-home", [360, 720]],
  ["images/screen-artist-profile.webp", "screen-profile", [360, 720]],
  ["images/screen-services.webp", "screen-services", [360, 720]],
  ["images/screen-track.webp", "screen-track", [360, 720]],
  ["images/screen-studio.webp", "screen-studio", [360, 720]],
  ["brand/logo-emblem.png", "logo", [96, 192]],
  // The app's own illustrations (transparent, so no blurred preview) and service-category photos.
  ["art/support.webp", "art-support", [348]],
  ["art/refund.webp", "art-refund", [315, 630]],
  ["art/flower-left.webp", "art-flower-left", [291]],
  ["art/flower-right.webp", "art-flower-right", [315]],
  ["looks/bridal-makeup.jpg", "look-bridal", [240, 480]],
  ["looks/party-makeup.jpg", "look-party", [240, 480]],
  ["looks/hd-makeup.jpg", "look-hd", [240, 480]],
  ["looks/hair-styling.jpg", "look-hair", [240, 480]],
  ["looks/nail-art.jpg", "look-nails", [240, 480]],
  ["looks/manicure.jpg", "look-manicure", [240, 480]],
];

/** Every character the page uses, plus room for small copy edits. */
const glyphs =
  " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~" +
  "₹·•–—‘’“”…→←↗×✓";

const fonts = [
  ["fonts/PlayfairDisplay-Regular.ttf", "playfair-regular.woff2"],
  ["fonts/PlayfairDisplay-Italic.ttf", "playfair-italic.woff2"],
  ["fonts/Inter-Regular.woff2", "inter-regular.woff2"],
  ["fonts/Inter-SemiBold.woff2", "inter-semibold.woff2"],
];

/**
 * The app screenshots were captured on the web build, where the floating tab bar has a strip of
 * half-scrolled content (a cut-off artist name, buttons) under it. Every screenshot is cut at the
 * bottom edge of the tab bar, the same height for all so they can swap inside one phone frame.
 */
const SCREEN_HEIGHT = 1664;

await Promise.all([imgOut, fontOut, genOut].map((d) => mkdir(d, { recursive: true })));

const sizes = {};
const lqip = [];

for (const [src, name, widths] of images) {
  const raw = await readFile(path.join(source, src));
  const isScreen = name.startsWith("screen-");
  const isArt = name.startsWith("art-");
  const input = isScreen
    ? await sharp(raw).extract({ left: 0, top: 0, width: 780, height: SCREEN_HEIGHT }).png().toBuffer()
    : raw;
  const meta = await sharp(input).metadata();
  sizes[name] = { width: meta.width, height: meta.height };

  for (const w of widths.filter((w) => w <= meta.width)) {
    const resized = sharp(input).resize({ width: w, withoutEnlargement: true });
    await resized.clone().avif({ quality: name === "logo" ? 70 : isScreen ? 64 : isArt ? 66 : 52, effort: 6 }).toFile(path.join(imgOut, `${name}-${w}.avif`));
    await resized.clone().webp({ quality: isScreen ? 84 : isArt ? 86 : 74, effort: 6 }).toFile(path.join(imgOut, `${name}-${w}.webp`));
  }
  if (name === "logo") {
    await sharp(input).resize(64).png({ compressionLevel: 9, palette: true }).toFile(path.join(root, "public", "favicon.png"));
    continue;
  }

  if (isArt) {
    console.log(`${name}: ${meta.width}×${meta.height}`);
    continue;
  }

  // 24px wide, blurred by the browser: about 300 bytes each, inlined in CSS.
  const tiny = await sharp(input).resize({ width: 24 }).webp({ quality: 40 }).toBuffer();
  lqip.push(`.lqip-${name}{background-image:url(data:image/webp;base64,${tiny.toString("base64")})}`);
  console.log(`${name}: ${meta.width}×${meta.height}`);
}

await writeFile(path.join(genOut, "lqip.css"), `/* Generated by scripts/build-assets.mjs */\n${lqip.join("\n")}\n`);
await writeFile(path.join(genOut, "images.json"), `${JSON.stringify(sizes, null, 2)}\n`);

for (const [src, out] of fonts) {
  const input = await readFile(path.join(source, src));
  const woff2 = await subsetFont(input, glyphs, { targetFormat: "woff2" });
  await writeFile(path.join(fontOut, out), woff2);
  console.log(`${out}: ${(woff2.length / 1024).toFixed(1)} KB (from ${(input.length / 1024).toFixed(1)} KB)`);
}
