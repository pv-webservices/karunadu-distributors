// Resolves an image id at build time:
//   1. AI-generated   public/images/gen/<id>.webp     (npm run images:generate)
//   2. Real photo     public/images/photos/<id>.webp  (npm run images:prepare)
//   3. null           -> components render an illustrated tile instead
// Intrinsic sizes are read from the WebP headers so every <img> gets width/height and true srcset widths.
import { existsSync, openSync, readSync, closeSync } from "node:fs";
import { join } from "node:path";

export interface ImageVariant {
  src: string;
  width: number;
  height: number;
}

export interface ResolvedImage {
  src: string;
  srcSm: string;
  width: number;
  height: number;
  smWidth: number;
  source: "generated" | "photo";
}

const ROOT = process.cwd();

/** Reads width/height from a WebP file header (VP8, VP8L or VP8X). */
export function webpSize(file: string): { width: number; height: number } {
  const fd = openSync(file, "r");
  const buf = Buffer.alloc(30);
  try {
    readSync(fd, buf, 0, 30, 0);
  } finally {
    closeSync(fd);
  }
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") throw new Error(`Not a WebP file: ${file}`);
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  if (chunk === "VP8L") {
    const b = buf.readUInt32LE(21);
    return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  throw new Error(`Unknown WebP chunk ${chunk} in ${file}`);
}

const cache = new Map<string, ResolvedImage | null>();

function check(folder: string, id: string): ResolvedImage | null {
  const key = `${folder}/${id}`;
  if (cache.has(key)) return cache.get(key)!;
  const file = join(ROOT, "public", "images", folder, `${id}.webp`);
  let result: ResolvedImage | null = null;
  if (existsSync(file)) {
    const smFile = join(ROOT, "public", "images", folder, `${id}-sm.webp`);
    const hasSm = existsSync(smFile);
    const { width, height } = webpSize(file);
    const src = `/images/${folder}/${id}.webp`;
    result = {
      src,
      srcSm: hasSm ? `/images/${folder}/${id}-sm.webp` : src,
      width,
      height,
      smWidth: hasSm ? webpSize(smFile).width : width,
      source: folder === "gen" ? "generated" : "photo",
    };
  }
  cache.set(key, result);
  return result;
}

export function resolveImage(...ids: Array<string | undefined>): ResolvedImage | null {
  for (const id of ids) {
    if (!id) continue;
    const found = check("gen", id) ?? check("photos", id);
    if (found) return found;
  }
  return null;
}
