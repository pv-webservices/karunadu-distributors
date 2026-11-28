// Optimise the client's real photos into public/images/photos/<id>.webp and <id>-sm.webp,
// Logo and favicon files are built separately by scripts/images/brand-assets.mjs (npm run images:brand).
// Usage: npm run images:prepare
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { photoTasks } from "./photos.mjs";

const SRC = "source-files/photos";
const OUT = "public/images/photos";

async function preparePhoto(task) {
  const [large, small] = task.widths ?? [900, 480];
  let base = sharp(join(SRC, task.src)).rotate();
  if (task.crop) base = base.extract(task.crop);
  const buf = await base.toBuffer();
  const meta = await sharp(buf).metadata();
  let cropped = sharp(buf);
  if (task.aspect) {
    const w = meta.width;
    const h = meta.height;
    const targetH = Math.min(h, Math.round(w / task.aspect));
    const targetW = Math.round(targetH * task.aspect);
    cropped = cropped.extract({
      left: Math.round((w - targetW) / 2),
      top: Math.round((h - targetH) * 0.55),
      width: targetW,
      height: targetH,
    });
  }
  const finalBuf = await cropped.toBuffer();
  for (const [width, suffix] of [[large, ""], [small, "-sm"]]) {
    const info = await sharp(finalBuf)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 76, effort: 6 })
      .toFile(join(OUT, `${task.id}${suffix}.webp`));
    console.log(`${task.id}${suffix}.webp ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`);
  }
}

await mkdir(OUT, { recursive: true });
for (const task of photoTasks) await preparePhoto(task);
