// Static audit of the built site (dist/). Run after `npm run build`: `npm run audit`.
// Checks titles, descriptions, headings, images, canonicals, robots meta, Open Graph, JSON-LD,
// sitemap/indexability consistency, internal links, WhatsApp/tel links and the absence of email.
// Exits 1 on any error. No dependencies.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DIST = "dist";
const ORIGIN = "https://karunadudistributors.com";
const WHATSAPP = "919483269148";
const TITLE_MAX = 65;
const DESC_MIN = 70;
const DESC_MAX = 170;

const errors = [];
const warnings = [];
const err = (page, msg) => errors.push(`${page}: ${msg}`);
const warn = (page, msg) => warnings.push(`${page}: ${msg}`);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
// Count user-perceived characters (Kannada vowel signs and viramas join their consonant).
const segmenter = new Intl.Segmenter("kn", { granularity: "grapheme" });
const len = (s) => [...segmenter.segment(s)].length;
const attr = (tag, name) => {
  // Also matches bare attributes (Astro renders alt="" as a bare `alt`).
  const m = tag.match(new RegExp(`\\s${name}(?:=(?:"([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=[\\s/>])`, "i"));
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? "") : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) ?? [];
const meta = (html, key, kind = "name") => {
  const t = tags(html, "meta").find((m) => attr(m, kind) === key);
  return t ? attr(t, "content") : null;
};
const strip = (s) => decode(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

/** dist file -> URL path ("dist/about/index.html" -> "/about/"). */
function urlPath(file) {
  const rel = relative(DIST, file).split(sep).join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

/** URL path -> file in dist, or null. */
function resolvePath(path) {
  const clean = decodeURIComponent(path.split("#")[0].split("?")[0]);
  if (!clean) return "self";
  const candidates = clean.endsWith("/") ? [join(DIST, clean, "index.html")] : [join(DIST, clean)];
  return candidates.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

if (!existsSync(DIST)) {
  console.error("dist/ not found. Run `npm run build` first.");
  process.exit(1);
}

const files = walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith(".html"));
const pages = htmlFiles.map((file) => ({ file, path: urlPath(file), html: readFileSync(file, "utf8") }));
const titles = new Map();
const descs = new Map();
const indexable = new Set();
const noindexed = new Set();
let linkCount = 0;
let waCount = 0;
let telCount = 0;

for (const { path, html } of pages) {
  const page = path;
  const is404 = path === "/404.html";

  // Robots / canonical
  const robots = meta(html, "robots");
  if (!robots) err(page, "missing robots meta");
  const isNoindex = Boolean(robots && /noindex/i.test(robots));
  (isNoindex ? noindexed : indexable).add(path);
  if (is404 && !isNoindex) err(page, "404 page must be noindex");
  if (!isNoindex && !/max-image-preview:large/.test(robots ?? "")) err(page, "indexable page robots meta lacks max-image-preview:large");
  const canon = tags(html, "link").filter((l) => attr(l, "rel") === "canonical");
  if (isNoindex && canon.length) err(page, "noindex page must not have a canonical");
  if (!isNoindex) {
    if (canon.length !== 1) err(page, `expected 1 canonical, found ${canon.length}`);
    else if (attr(canon[0], "href") !== `${ORIGIN}${path}`) err(page, `canonical ${attr(canon[0], "href")} is not self-referencing (${ORIGIN}${path})`);
  }

  // Title / description
  const title = strip((html.match(/<title>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");
  if (!title) err(page, "missing <title>");
  else if (len(title) > TITLE_MAX) err(page, `title is ${len(title)} chars (max ${TITLE_MAX}): "${title}"`);
  if (!isNoindex) titles.set(title, [...(titles.get(title) ?? []), page]);
  const desc = meta(html, "description") ?? "";
  if (!desc) err(page, "missing meta description");
  else if (len(desc) < DESC_MIN || len(desc) > DESC_MAX) err(page, `description is ${len(desc)} chars (want ${DESC_MIN}-${DESC_MAX})`);
  if (!isNoindex) descs.set(desc, [...(descs.get(desc) ?? []), page]);

  // Headings
  const headings = [...html.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
  const h1s = headings.filter((h) => h === 1).length;
  if (h1s !== 1) err(page, `expected exactly one <h1>, found ${h1s}`);
  if (headings[0] !== 1) err(page, `first heading is h${headings[0]}, expected h1`);
  headings.forEach((h, i) => {
    if (i > 0 && h > headings[i - 1] + 1) err(page, `heading level skips from h${headings[i - 1]} to h${h} (heading #${i + 1})`);
  });

  // Images
  for (const img of tags(html, "img")) {
    const src = attr(img, "src") ?? "";
    if (attr(img, "alt") === null) err(page, `<img> without alt: ${src}`);
    if (!attr(img, "width") || !attr(img, "height")) err(page, `<img> without width/height: ${src}`);
    if (!attr(img, "loading")) warn(page, `<img> without loading attribute: ${src}`);
    if (src.startsWith("/") && !resolvePath(src)) err(page, `missing image ${src}`);
    for (const part of (attr(img, "srcset") ?? "").split(",").map((p) => p.trim().split(/\s+/)[0]).filter(Boolean)) {
      if (part.startsWith("/") && !resolvePath(part)) err(page, `missing srcset image ${part}`);
    }
  }
  const eager = tags(html, "img").filter((i) => attr(i, "fetchpriority") === "high").length;
  if (eager > 1) warn(page, `${eager} images with fetchpriority=high`);

  // Open Graph / Twitter
  for (const key of ["og:title", "og:description", "og:url", "og:type", "og:image", "og:image:width", "og:image:height", "og:image:alt", "og:site_name"]) {
    if (!meta(html, key, "property")) err(page, `missing ${key}`);
  }
  for (const key of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
    if (!meta(html, key)) err(page, `missing ${key}`);
  }
  const ogImg = meta(html, "og:image", "property") ?? "";
  if (ogImg.startsWith(ORIGIN) && !resolvePath(ogImg.slice(ORIGIN.length))) err(page, `og:image file missing: ${ogImg}`);

  // Icons + manifest
  for (const href of ["/favicon.ico", "/favicon.svg", "/favicon-96x96.png", "/apple-touch-icon.png", "/site.webmanifest"]) {
    if (!html.includes(`href="${href}"`)) err(page, `head does not reference ${href}`);
    if (!resolvePath(href)) err(page, `${href} missing from dist`);
  }

  // JSON-LD
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  if (!ld.length) err(page, "missing JSON-LD");
  for (const block of ld) {
    if (block.includes("<")) err(page, "JSON-LD contains an unescaped <");
    let data;
    try {
      data = JSON.parse(block);
    } catch (e) {
      err(page, `invalid JSON-LD: ${e.message}`);
      continue;
    }
    const types = (data["@graph"] ?? [data]).map((n) => n["@type"]);
    if (!types.includes("WholesaleStore")) err(page, "JSON-LD lacks the WholesaleStore (LocalBusiness) node");
    if (!types.includes("WebSite")) err(page, "JSON-LD lacks the WebSite node");
    if (!isNoindex && path !== "/" && path !== "/kn/" && !types.includes("BreadcrumbList")) err(page, "inner page lacks BreadcrumbList JSON-LD");
    if (/"email"/i.test(block)) err(page, "JSON-LD contains an email property");
  }

  // Links
  for (const a of tags(html, "a")) {
    const href = attr(a, "href");
    if (href === null) continue;
    linkCount += 1;
    if (/^mailto:/i.test(href)) err(page, `mailto link: ${href}`);
    if (/^https:\/\/wa\.me\//.test(href)) {
      waCount += 1;
      const m = href.match(/^https:\/\/wa\.me\/(\d+)\?text=(.+)$/);
      if (!m) err(page, `malformed WhatsApp link: ${href}`);
      else {
        if (m[1] !== WHATSAPP) err(page, `WhatsApp link uses ${m[1]}, expected ${WHATSAPP}`);
        try {
          if (!decodeURIComponent(m[2]).trim()) err(page, "WhatsApp link has empty prefilled text");
        } catch {
          err(page, `WhatsApp text is not valid URL encoding: ${href}`);
        }
      }
      if (attr(a, "target") === "_blank" && !/noopener/.test(attr(a, "rel") ?? "")) err(page, `target=_blank without rel=noopener: ${href}`);
      continue;
    }
    if (/^tel:/.test(href)) {
      telCount += 1;
      if (!/^tel:\+\d{10,15}$/.test(href)) err(page, `bad tel link: ${href}`);
      continue;
    }
    if (/^(https?:)?\/\//.test(href)) {
      if (href.startsWith(ORIGIN)) err(page, `absolute internal link (use a relative path): ${href}`);
      if (/^https?:\/\/(www\.)?karunadudistributors\.com/.test(href) && !href.startsWith(ORIGIN)) err(page, `link to non-canonical host: ${href}`);
      if (attr(a, "target") === "_blank" && !/noopener/.test(attr(a, "rel") ?? "")) err(page, `target=_blank without rel=noopener: ${href}`);
      continue;
    }
    if (href.startsWith("#") || /^[a-z]+:/i.test(href)) continue;
    if (!href.startsWith("/")) {
      err(page, `relative link without leading slash: ${href}`);
      continue;
    }
    const pathOnly = href.split("#")[0].split("?")[0];
    if (!/\.[a-z0-9]+$/i.test(pathOnly) && !pathOnly.endsWith("/")) err(page, `internal link without trailing slash: ${href}`);
    if (pathOnly !== pathOnly.toLowerCase()) err(page, `internal link not lowercase: ${href}`);
    if (!resolvePath(href)) err(page, `broken internal link: ${href}`);
  }

  // Email / obsolete form endpoints anywhere in the page
  if (/formsubmit|mailto:|nodemailer|smtp\./i.test(html)) err(page, "contains an email-form reference (formsubmit/mailto/smtp)");
  const emails = html.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}(?:\.[A-Za-z]{2,})?/g) ?? [];
  if (emails.length) err(page, `email-like text found: ${[...new Set(emails)].join(", ")}`);
  if (/<form\b[^>]*\baction=/i.test(html)) err(page, "a <form> has an action attribute (forms must not submit anywhere)");
  if (/<form\b[^>]*\bmethod=["']?post/i.test(html)) err(page, "a <form> uses POST");
}

for (const [t, ps] of titles) if (ps.length > 1) err(ps.join(", "), `duplicate title "${t}"`);
for (const [d, ps] of descs) if (ps.length > 1) err(ps.join(", "), `duplicate description "${d.slice(0, 60)}…"`);

// Sitemap
const sitemapFile = join(DIST, "sitemap.xml");
if (!existsSync(sitemapFile)) err("sitemap.xml", "missing");
else {
  const xml = readFileSync(sitemapFile, "utf8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const locPaths = new Set();
  for (const loc of locs) {
    if (!loc.startsWith(ORIGIN)) err("sitemap.xml", `URL not on canonical origin: ${loc}`);
    const p = loc.slice(ORIGIN.length);
    locPaths.add(p);
    if (!resolvePath(p)) err("sitemap.xml", `URL has no page: ${loc}`);
    if (noindexed.has(p)) err("sitemap.xml", `noindex page listed: ${loc}`);
  }
  for (const p of indexable) if (!locPaths.has(p)) err("sitemap.xml", `indexable page missing from sitemap: ${p}`);
  if (locs.length !== new Set(locs).size) err("sitemap.xml", "duplicate URLs");
}

// robots.txt
const robotsFile = join(DIST, "robots.txt");
if (!existsSync(robotsFile)) err("robots.txt", "missing");
else {
  const txt = readFileSync(robotsFile, "utf8");
  if (!txt.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) err("robots.txt", "missing or wrong Sitemap directive");
  if (/Disallow:\s*\/(\s|$)/m.test(txt)) err("robots.txt", "blocks the whole site");
  if (/Disallow:.*(\.css|\.js|_astro|favicon|images)/i.test(txt)) err("robots.txt", "blocks CSS/JS/images/icons");
}

// Manifest
const manifestFile = join(DIST, "site.webmanifest");
if (existsSync(manifestFile)) {
  const m = JSON.parse(readFileSync(manifestFile, "utf8"));
  for (const k of ["name", "short_name", "icons", "theme_color", "background_color"]) if (!m[k]) err("site.webmanifest", `missing ${k}`);
  for (const icon of m.icons ?? []) if (!resolvePath(icon.src)) err("site.webmanifest", `icon missing: ${icon.src}`);
} else err("site.webmanifest", "missing");

// Client bundles: no email strings, form endpoints or console logging of enquiry data
for (const f of files.filter((f) => /\.(js|css|json|webmanifest|txt|xml)$/.test(f))) {
  const body = readFileSync(f, "utf8");
  const rel = relative(DIST, f);
  if (/formsubmit|nodemailer|mailto:/i.test(body)) err(rel, "contains an email-form reference");
  if (/\.js$/.test(f) && /console\.(log|info|debug)\(/.test(body)) err(rel, "contains console logging");
  if (/\.js$/.test(f) && /fetch\(|XMLHttpRequest|sendBeacon/.test(body)) err(rel, "client script makes network requests");
}

// Unreferenced files in public/images (dead weight)
const allText = pages.map((p) => p.html).join("\n") + files.filter((f) => /\.(css|js|webmanifest)$/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n");
for (const f of files.filter((f) => f.startsWith(join(DIST, "images")))) {
  const url = `/${relative(DIST, f).split(sep).join("/")}`;
  if (!allText.includes(url)) warn("images", `unreferenced file ${url}`);
}

console.log(`Audited ${pages.length} HTML pages (${indexable.size} indexable, ${noindexed.size} noindex), ${linkCount} links (${waCount} WhatsApp, ${telCount} tel).`);
for (const w of warnings) console.log(`WARN  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(errors.length ? `\n${errors.length} error(s), ${warnings.length} warning(s).` : `\nSEO audit passed with 0 errors, ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
