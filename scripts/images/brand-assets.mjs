// Builds every logo-derived file from the approved master logo:
//   favicon.ico (48x48), favicon-48x48.png, favicon-96x96.png, favicon.svg, apple-touch-icon.png (180),
//   web-app-manifest-192x192.png, web-app-manifest-512x512.png, site.webmanifest,
//   images/brand/logo.webp (header/footer, 2x of 54px) and images/og/og-default.jpg (1200x630).
// Run: npm run images:brand
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const LOGO_SRC = "source-files/brand/karunadu-logo-master.webp";
const OG_BG_CANDIDATES = ["source-files/generated/hero-distribution.png", "public/images/gen/hero-distribution.webp"];
const PUBLIC = "public";
const BG = "#ffffff"; // solid background behind the round badge
const THEME = "#1f6b3a";

/** The badge trimmed of its outer white margin, as a square PNG on a solid background. */
async function squareBadge(padRatio) {
  const trimmed = await sharp(LOGO_SRC).trim({ background: BG, threshold: 20 }).png().toBuffer();
  const { width, height } = await sharp(trimmed).metadata();
  const size = Math.max(width, height);
  const pad = Math.round(size * padRatio);
  return sharp(trimmed)
    .resize(size, size, { fit: "contain", background: BG })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: BG })
    .flatten({ background: BG })
    .png()
    .toBuffer();
}

/** Transparent circular cut of the badge (for the header/footer on coloured backgrounds). */
async function circularBadge() {
  const square = await squareBadge(0);
  const { width: size } = await sharp(square).metadata();
  const r = size / 2;
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r - 0.5}" fill="#fff"/></svg>`);
  return sharp(square).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

/** ICO container holding a single PNG image (supported by all current browsers). */
function pngToIco(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count
  header.writeUInt8(size >= 256 ? 0 : size, 6);
  header.writeUInt8(size >= 256 ? 0 : size, 7);
  header.writeUInt8(0, 8); // palette
  header.writeUInt8(0, 9); // reserved
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18); // offset
  return Buffer.concat([header, png]);
}

async function main() {
  if (!existsSync(LOGO_SRC)) throw new Error(`Missing master logo: ${LOGO_SRC}`);
  await mkdir(`${PUBLIC}/images/brand`, { recursive: true });
  await mkdir(`${PUBLIC}/images/og`, { recursive: true });

  const tight = await squareBadge(0.02); // small sizes: as large as possible
  const roomy = await squareBadge(0.08); // home-screen / maskable-safe sizes
  const png = (buf, size) => sharp(buf).resize(size, size).png({ compressionLevel: 9, palette: true, quality: 92 }).toBuffer();

  const fav48 = await png(tight, 48);
  await writeFile(`${PUBLIC}/favicon-48x48.png`, fav48);
  await writeFile(`${PUBLIC}/favicon.ico`, pngToIco(fav48, 48));
  await writeFile(`${PUBLIC}/favicon-96x96.png`, await png(tight, 96));
  await writeFile(`${PUBLIC}/apple-touch-icon.png`, await png(roomy, 180));
  await writeFile(`${PUBLIC}/web-app-manifest-192x192.png`, await png(roomy, 192));
  await writeFile(`${PUBLIC}/web-app-manifest-512x512.png`, await png(roomy, 512));

  // SVG favicon: wraps a 96px PNG of the badge on its solid square (the logo is raster artwork).
  const svgPng = (await png(tight, 96)).toString("base64");
  await writeFile(
    `${PUBLIC}/favicon.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="${BG}"/><image width="96" height="96" href="data:image/png;base64,${svgPng}"/></svg>\n`,
  );

  const manifest = {
    name: "Karunadu Distributors",
    short_name: "Karunadu",
    description: "Food, beverage and FMCG distributor in Bengaluru, Karnataka.",
    start_url: "/",
    scope: "/",
    display: "browser",
    lang: "en-IN",
    theme_color: THEME,
    background_color: "#fffaf1",
    icons: [
      { src: "/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  await writeFile(`${PUBLIC}/site.webmanifest`, `${JSON.stringify(manifest, null, 2)}\n`);

  // Header/footer logo: displayed at 42-54px, so 112px covers 2x screens.
  const circle = await circularBadge();
  await sharp(circle).resize(112, 112).webp({ quality: 88, alphaQuality: 90 }).toFile(`${PUBLIC}/images/brand/logo.webp`);

  // Open Graph / Twitter image: 1200x630, hero photo with the badge.
  const bgSrc = OG_BG_CANDIDATES.find((p) => existsSync(p));
  const badge = await sharp(circle).resize(260, 260).png().toBuffer();
  const ring = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280"><circle cx="140" cy="140" r="138" fill="#fff"/></svg>`);
  const base = bgSrc
    ? sharp(bgSrc).resize(1200, 630, { fit: "cover", position: "centre" })
    : sharp({ create: { width: 1200, height: 630, channels: 3, background: THEME } });
  await base
    .composite([
      { input: ring, left: 48, top: 48 },
      { input: badge, left: 58, top: 58 },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`${PUBLIC}/images/og/og-default.jpg`);

  console.log("brand assets written");
}

await main();
