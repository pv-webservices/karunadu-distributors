// Lighthouse (mobile, simulated throttling) for one or more URLs.
//   npm run lighthouse -- https://karunadudistributors.com/ https://karunadudistributors.com/products/
// Lab data only: TBT stands in for INP, which needs real-user (field) data from CrUX/Search Console.
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const urls = process.argv.slice(2);
if (!urls.length) {
  console.error("Usage: npm run lighthouse -- <url> [url...]");
  process.exit(1);
}

const chrome = await chromeLauncher.launch({ chromeFlags: ["--headless=new", "--no-sandbox"] });
const rows = [];
try {
  for (const url of urls) {
    const result = await lighthouse(url, { port: chrome.port, output: "json", logLevel: "error", onlyCategories: ["performance", "accessibility", "best-practices", "seo"] });
    const { categories: c, audits: a } = result.lhr;
    rows.push({
      url,
      performance: Math.round(c.performance.score * 100),
      accessibility: Math.round(c.accessibility.score * 100),
      bestPractices: Math.round(c["best-practices"].score * 100),
      seo: Math.round(c.seo.score * 100),
      FCP: a["first-contentful-paint"].displayValue,
      LCP: a["largest-contentful-paint"].displayValue,
      CLS: a["cumulative-layout-shift"].displayValue,
      TBT: a["total-blocking-time"].displayValue,
      SI: a["speed-index"].displayValue,
      weight: a["total-byte-weight"].displayValue,
    });
  }
} finally {
  chrome.kill();
}
console.table(rows);
console.log(JSON.stringify(rows));
