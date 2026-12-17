/**
 * Turns the real Dreamy Look photos, app screenshots, logo and fonts (kept in the monorepo's
 * apps/website) into small, responsive files for this page:
 *   public/img/<name>-<width>.avif|webp   responsive photo sizes
 *   public/fonts/*.woff2                  Latin subsets of the brand fonts
 *   src/generated/lqip.css                tiny blurred previews shown while photos load
 *   src/generated/images.json             real width and height of every source image
 *
 * Run with `pnpm assets` after changing a source image. Output is committed, so a normal
 * `pnpm dev` or `pnpm build` does not need it. Outside the monorepo, point WEBSITE_DIR at a
 * copy of apps/website: `WEBSITE_DIR=../dreamy/apps/website pnpm assets`.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import subsetFont from "subset-font";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const website = path.resolve(root, process.env.WEBSITE_DIR ?? path.join("..", "website"));
if (!existsSync(path.join(website, "public", "images"))) {
  console.error(
    `Source photos not found in ${website}.\n` +
      "Set WEBSITE_DIR to the Dreamy Look website folder (apps/website in the monorepo). " +
      "The generated images are already committed, so dev and build work without this step.",
  );
  process.exit(1);
}
const imgOut = path.join(root, "public", "img");
const fontOut = path.join(root, "public", "fonts");
const genOut = path.join(root, "src", "generated");

/** Source file, output name and the widths the page asks for. */
const images = [
  ["public/images/hero.jpg", "hero", [480, 760, 1200]],
  ["public/images/about.jpg", "about", [480, 760, 1200]],
  ["public/images/artists.jpg", "artists", [480, 760, 1200]],
  ["public/images/about-wide.jpg", "studio", [640, 1024, 1600]],
  ["public/images/service-makeup.jpg", "service-makeup", [480, 800, 1200]],
  ["public/images/service-hair.jpg", "service-hair", [480, 800, 1200]],
  ["public/images/service-skincare.jpg", "service-skincare", [480, 800, 1200]],
  ["public/images/service-nails.jpg", "service-nails", [480, 800, 1200]],
  ["public/images/service-mehndi.jpg", "service-mehndi", [480, 800, 1200]],
  ["public/images/screen-home.webp", "screen-home", [360, 720]],
  ["public/images/screen-artist-profile.webp", "screen-profile", [360, 720]],
  ["public/images/screen-services.webp", "screen-services", [360, 720]],
  ["public/images/screen-track.webp", "screen-track", [360, 720]],
  ["public/images/screen-studio.webp", "screen-studio", [360, 720]],
  ["public/brand/logo-emblem.png", "logo", [96, 192]],
];

/** Every character the page uses, plus room for small copy edits. */
const glyphs =
  " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~" +
  "₹·•–—‘’“”…→←↗×✓";

const fonts = [
  ["src/app/fonts/PlayfairDisplay-Regular.ttf", "playfair-regular.woff2"],
  ["src/app/fonts/PlayfairDisplay-Italic.ttf", "playfair-italic.woff2"],
  ["src/app/fonts/Inter-Regular.woff2", "inter-regular.woff2"],
  ["src/app/fonts/Inter-SemiBold.woff2", "inter-semibold.woff2"],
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
  const raw = await readFile(path.join(website, src));
  const isScreen = name.startsWith("screen-");
  const input = isScreen
    ? await sharp(raw).extract({ left: 0, top: 0, width: 780, height: SCREEN_HEIGHT }).png().toBuffer()
    : raw;
  const meta = await sharp(input).metadata();
  sizes[name] = { width: meta.width, height: meta.height };

  for (const w of widths.filter((w) => w <= meta.width)) {
    const resized = sharp(input).resize({ width: w, withoutEnlargement: true });
    await resized.clone().avif({ quality: name === "logo" ? 70 : isScreen ? 64 : 52, effort: 6 }).toFile(path.join(imgOut, `${name}-${w}.avif`));
    await resized.clone().webp({ quality: isScreen ? 84 : 74, effort: 6 }).toFile(path.join(imgOut, `${name}-${w}.webp`));
  }
  if (name === "logo") {
    await sharp(input).resize(64).png({ compressionLevel: 9, palette: true }).toFile(path.join(root, "public", "favicon.png"));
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
  const input = await readFile(path.join(website, src));
  const woff2 = await subsetFont(input, glyphs, { targetFormat: "woff2" });
  await writeFile(path.join(fontOut, out), woff2);
  console.log(`${out}: ${(woff2.length / 1024).toFixed(1)} KB (from ${(input.length / 1024).toFixed(1)} KB)`);
}
