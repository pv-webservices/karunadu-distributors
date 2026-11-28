// Browser tests against the built site (dist/), served locally with Vercel-like behaviour
// (dist/404.html with a real 404 status). Uses the installed Chrome/Edge via playwright-core.
//   npm run build && npm run test:e2e
// Safety: window.open is stubbed, and requests to wa.me / api.whatsapp.com / tel: are blocked,
// so no WhatsApp message, chat or call is ever started.
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright-core";
import axe from "axe-core";

const DIST = "dist";
const WA = "919483269148";
const VIEWPORTS = [320, 375, 768, 1024, 1440];
const CHROME_PATHS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".woff": "font/woff" };

function serve() {
  const server = http.createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = join(DIST, path.endsWith("/") ? `${path}index.html` : path);
    let status = 200;
    if (!existsSync(file) || !statSync(file).isFile()) {
      file = join(DIST, "404.html");
      status = 404;
    }
    res.writeHead(status, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  if (!ok) console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
};

const sitemapPaths = [...readFileSync(join(DIST, "sitemap.xml"), "utf8").matchAll(/<loc>https:\/\/karunadudistributors\.com([^<]+)<\/loc>/g)].map((m) => m[1]);
const pages = [...sitemapPaths, "/404.html"];

async function newPage(browser, base, opts = {}) {
  const context = await browser.newContext({ viewport: { width: opts.width ?? 1440, height: 900 }, javaScriptEnabled: opts.js ?? true, reducedMotion: opts.reducedMotion ?? "no-preference" });
  await context.route(/^https:\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//, (r) => r.abort());
  // Third-party map embed is not under test; keep runs offline-safe and deterministic.
  await context.route(/^https:\/\/(www\.)?google\.[^/]+\/maps/, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>map</title>" }));
  await context.addInitScript(({ blocked }) => {
    window.__opened = [];
    window.open = (url) => {
      window.__opened.push(String(url));
      return blocked ? null : { opener: window, closed: false };
    };
  }, { blocked: Boolean(opts.blockPopup) });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => { const u = r.url(); if (u.startsWith(base)) errors.push(`request failed ${u}`); });
  page.on("response", (r) => { const u = r.url(); if (u.startsWith(base) && r.status() >= 400 && !u.endsWith("/does-not-exist/")) errors.push(`${r.status()} ${u}`); });
  return { context, page, errors };
}

async function runAxe(page) {
  await page.addScriptTag({ content: axe.source });
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, resultTypes: ["violations"] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes[0]?.target?.join(" ") }));
  });
}

async function formTests(browser, base) {
  // 1. Validation: empty submit -> summary, aria-invalid, focus on first invalid, no window.open.
  let { context, page } = await newPage(browser, base, { width: 375 });
  await page.goto(`${base}/contact/`);
  const form = page.locator('form[data-panel="r"]');
  await form.locator('button[type="submit"]').click();
  check("form: error summary shown on empty submit", await form.locator("[data-form-summary]").isVisible());
  check("form: summary counts errors", /5 fields/.test(await form.locator("[data-form-summary]").textContent()), await form.locator("[data-form-summary]").textContent());
  const firstId = await page.evaluate(() => document.activeElement?.getAttribute("name"));
  check("form: focus moves to first invalid field", firstId === "shop", String(firstId));
  const shop = form.locator('input[name="shop"]');
  check("form: aria-invalid set", (await shop.getAttribute("aria-invalid")) === "true");
  const described = await shop.getAttribute("aria-describedby");
  check("form: error linked via aria-describedby", Boolean(described) && (await page.locator(`#${described}`).textContent()).length > 0);
  check("form: nothing opened when invalid", (await page.evaluate(() => window.__opened.length)) === 0);

  // 2. Programmatic/autofilled values (no input events) + bad phone -> phone error, values kept.
  await page.evaluate(() => {
    const f = document.querySelector('form[data-panel="r"]');
    f.querySelector('[name="shop"]').value = "Sri Laxmi Stores";
    f.querySelector('[name="name"]').value = "Ravi";
    f.querySelector('[name="phone"]').value = "98765";
    f.querySelector('[name="area"]').value = "Whitefield";
    f.querySelector('[name="consent"]').checked = true;
  });
  await form.locator('button[type="submit"]').click();
  check("form: invalid autofilled phone rejected", (await form.locator('input[name="phone"]').getAttribute("aria-invalid")) === "true");
  check("form: entered values kept after failed validation", (await shop.inputValue()) === "Sri Laxmi Stores" && (await form.locator('input[name="area"]').inputValue()) === "Whitefield");
  check("form: still nothing opened", (await page.evaluate(() => window.__opened.length)) === 0);

  // 3. Valid -> one wa.me URL with the right number and contextual text; honest status; values kept.
  await form.locator('input[name="phone"]').fill("+91 98765 43210");
  await form.locator('button[type="submit"]').click();
  const opened = await page.evaluate(() => window.__opened);
  check("form: opens exactly one WhatsApp URL", opened.length === 1, JSON.stringify(opened));
  const url = new URL(opened[0] ?? "https://invalid/");
  check("form: correct WhatsApp number", url.origin === "https://wa.me" && url.pathname === `/${WA}`, url.toString());
  const text = url.searchParams.get("text") ?? "";
  check("form: message contains entered details", text.includes("Sri Laxmi Stores") && text.includes("+91 98765 43210") && text.includes("Whitefield"), text);
  check("form: message includes page context", text.includes("/contact/"), text);
  check("form: consent box not copied into message", !/consent|privacy/i.test(text), text);
  const status = (await form.locator("[data-form-status]").textContent()) ?? "";
  check("form: status explains message is not yet sent", /not sent until you tap Send/i.test(status), status);
  check("form: no false success claim", !/(sent successfully|message sent|thank you)/i.test(status), status);
  check("form: values kept after opening WhatsApp", (await shop.inputValue()) === "Sri Laxmi Stores");
  await context.close();

  // 4. Popup blocked -> warning with direct link + call, values kept.
  ({ context, page } = await newPage(browser, base, { width: 375, blockPopup: true }));
  await page.goto(`${base}/manufacturers/`);
  const mform = page.locator('form[data-panel="m"]');
  await mform.locator('input[name="company"]').fill("Fresh Tropics Foods");
  await mform.locator('input[name="name"]').fill("Asha, Sales Head");
  await mform.locator('input[name="phone"]').fill("9876543210");
  await mform.locator('select[name="category"]').selectOption({ index: 1 });
  await mform.locator('textarea[name="message"]').fill("Mango pulp & juices, FSSAI licensed");
  await mform.locator('input[name="consent"]').check();
  await mform.locator('button[type="submit"]').click();
  const mstatus = mform.locator("[data-form-status]");
  check("blocked popup: warning shown", (await mstatus.isVisible()) && /couldn't open WhatsApp/i.test(await mstatus.textContent()));
  const direct = await mstatus.locator('a[href^="https://wa.me/"]').getAttribute("href");
  check("blocked popup: direct WhatsApp link offered", Boolean(direct) && direct.startsWith(`https://wa.me/${WA}?text=`) && decodeURIComponent(direct).includes("Fresh Tropics Foods"));
  check("blocked popup: call fallback offered", (await mstatus.locator('a[href^="tel:+91"]').count()) === 1);
  check("blocked popup: no email fallback", (await mstatus.locator('a[href^="mailto:"]').count()) === 0);
  check("blocked popup: values kept", (await mform.locator('textarea[name="message"]').inputValue()) === "Mango pulp & juices, FSSAI licensed");
  await context.close();

  // 5. Consent required.
  ({ context, page } = await newPage(browser, base));
  await page.goto(`${base}/retailers/`);
  const rform = page.locator('form[data-panel="r"]');
  await rform.locator('input[name="shop"]').fill("Shop");
  await rform.locator('input[name="name"]').fill("Name");
  await rform.locator('input[name="phone"]').fill("9876543210");
  await rform.locator('input[name="area"]').fill("HSR");
  await rform.locator('button[type="submit"]').click();
  check("consent: required before opening WhatsApp", (await page.evaluate(() => window.__opened.length)) === 0 && (await rform.locator('input[name="consent"]').getAttribute("aria-invalid")) === "true");
  await context.close();

  // 6. Order list drawer.
  ({ context, page } = await newPage(browser, base, { width: 375 }));
  await page.goto(`${base}/products/`);
  await page.locator("[data-add-order]").first().click();
  await page.locator(".mbar [data-open-order]").click();
  await page.locator("#o-shop").fill("Sri Laxmi Stores");
  await page.locator("#o-area").fill("Varthur");
  await page.locator("[data-order-form] button[type=submit]").click();
  const orderUrl = await page.evaluate(() => window.__opened[0] ?? "");
  check("order list: opens WhatsApp with the list", orderUrl.startsWith(`https://wa.me/${WA}?text=`) && decodeURIComponent(orderUrl).includes("Sri Laxmi Stores"), orderUrl.slice(0, 120));
  const stored = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  check("order list: no personal details in browser storage", !/Sri Laxmi|Varthur/.test(stored), stored.slice(0, 200));
  await context.close();

  // 7. No JavaScript: composer hidden, direct link offered.
  ({ context, page } = await newPage(browser, base, { js: false }));
  await page.goto(`${base}/contact/`);
  check("no-JS: composer form hidden", !(await page.locator('form[data-panel="r"]').isVisible()));
  const nojs = page.locator(".eform__nojs a[href^='https://wa.me/']");
  check("no-JS: direct WhatsApp link visible", (await nojs.count()) > 0 && (await nojs.first().isVisible()));
  await context.close();
}

async function keyboardTests(browser, base) {
  const { context, page } = await newPage(browser, base, { width: 1440 });
  await page.goto(`${base}/`);
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => ({ cls: document.activeElement?.className, outline: getComputedStyle(document.activeElement).outlineStyle, top: document.activeElement.getBoundingClientRect().top }));
  check("keyboard: first Tab reaches the skip link", String(first.cls).includes("skip-link"), JSON.stringify(first));
  check("keyboard: skip link visible when focused", first.top >= 0, JSON.stringify(first));
  await page.keyboard.press("Enter");
  const afterSkip = await page.evaluate(() => document.activeElement?.id || location.hash);
  check("keyboard: skip link moves to main", afterSkip === "main" || afterSkip === "#main", afterSkip);
  // Focus visibility on the header WhatsApp CTA.
  const wa = page.locator(".header__wa");
  await wa.focus();
  const ring = await wa.evaluate((el) => { const s = getComputedStyle(el); return `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`; });
  check("keyboard: visible focus on WhatsApp CTA", !/^none 0px none$/.test(ring), ring);
  await context.close();

  // Map is click-to-load: no request to Google until the visitor asks for it.
  const mp = await newPage(browser, base, { width: 375 });
  const googleHits = [];
  mp.page.on("request", (r) => { if (/google\./.test(new URL(r.url()).host)) googleHits.push(r.url()); });
  await mp.page.goto(`${base}/contact/`);
  await mp.page.waitForTimeout(500);
  check("map: no Google request before click", googleHits.length === 0, googleHits.join(" "));
  await mp.page.locator("[data-map-load]").click();
  check("map: iframe loads after click", (await mp.page.locator(".mapembed iframe").count()) === 1);
  await mp.context.close();

  const rm = await newPage(browser, base, { width: 1440, reducedMotion: "reduce" });
  await rm.page.goto(`${base}/`);
  const motion = await rm.page.evaluate(() => {
    const hidden = [...document.querySelectorAll(".reveal")].filter((el) => getComputedStyle(el).opacity === "0").length;
    return { hidden, scroll: getComputedStyle(document.documentElement).scrollBehavior };
  });
  check("reduced motion: content not hidden behind reveal animations", motion.hidden === 0, JSON.stringify(motion));
  check("reduced motion: no smooth scrolling", motion.scroll !== "smooth", JSON.stringify(motion));
  await rm.context.close();
}

async function main() {
  const executablePath = CHROME_PATHS.find((p) => existsSync(p));
  if (!executablePath) throw new Error("No Chrome/Edge found. Set CHROME_PATH.");
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath, headless: true });
  let axeViolations = 0;
  try {
    // HTTP status of the 404 page.
    const res = await fetch(`${base}/does-not-exist/`);
    check("404: unknown URL returns HTTP 404 locally", res.status === 404, String(res.status));

    for (const path of pages) {
      for (const width of VIEWPORTS) {
        const { context, page, errors } = await newPage(browser, base, { width });
        await page.goto(`${base}${path}`, { waitUntil: "load" });
        const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        check(`${path} @${width}: no horizontal scroll`, m.sw <= m.cw, `${m.sw} > ${m.cw}`);
        // A usable WhatsApp CTA is always visible: mobile bar below 1024px, header button at 1024px+.
        const ctaSel = width < 1024 ? ".mbar__item--wa" : ".header__wa";
        const cta = page.locator(ctaSel);
        const box = (await cta.isVisible()) ? await cta.boundingBox() : null;
        check(`${path} @${width}: WhatsApp CTA visible`, Boolean(box), ctaSel);
        if (box) check(`${path} @${width}: WhatsApp CTA tap target >= 44px`, box.width >= 44 && box.height >= 44, `${box.width}x${box.height}`);
        const href = await cta.getAttribute("href");
        check(`${path} @${width}: CTA uses the client number`, href?.startsWith(`https://wa.me/${WA}?text=`), href);
        // Small tap targets among links/buttons (WCAG 2.2 target-size minimum 24px).
        if (width === 375) {
          const small = await page.evaluate(() => [...document.querySelectorAll("a[href], button")].filter((el) => {
            const r = el.getBoundingClientRect();
            // Inline links inside a sentence are exempt (WCAG 2.5.8 "inline" exception).
            const inline = getComputedStyle(el).display === "inline" && el.closest("p, li, span, label");
            return r.width > 0 && r.height > 0 && !inline && (r.width < 24 || r.height < 24);
          }).map((el) => el.textContent.trim().slice(0, 30) || el.getAttribute("aria-label")));
          check(`${path} @375: tap targets >= 24px`, small.length === 0, small.join(" | "));
        }
        if (width === 375 || width === 1440) {
          const v = await runAxe(page);
          axeViolations += v.reduce((n, x) => n + x.nodes, 0);
          check(`${path} @${width}: axe WCAG 2.1 AA`, v.length === 0, JSON.stringify(v));
        }
        check(`${path} @${width}: no console errors / failed requests`, errors.length === 0, errors.join(" | "));
        await context.close();
        if (process.env.E2E_PROGRESS) console.log(`done ${path} @${width}`);
      }
    }
    await formTests(browser, base);
    await keyboardTests(browser, base);
  } finally {
    await browser.close();
    server.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\nPages: ${pages.length} × ${VIEWPORTS.length} viewports. Checks: ${results.length}, passed: ${results.length - failed.length}, failed: ${failed.length}. Axe violation nodes: ${axeViolations}.`);
  process.exit(failed.length ? 1 : 0);
}

await main();
