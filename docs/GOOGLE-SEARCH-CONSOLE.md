# Google Search Console — setup and indexing guide

Site: **https://karunadudistributors.com/** (canonical; `www` must redirect here)
Hosting: Vercel · DNS / registrar: **Squarespace Domains** (nameservers `nsc1–4.squarespacedns.com`)
Sitemap: **https://karunadudistributors.com/sitemap.xml** (the project generates `sitemap.xml`, not `sitemap-index.xml`)

---

## 1. Pre-launch checklist (live domain)

Do these after the new version is deployed. Each line is a check you can run in a browser or with `curl -I <url>`.

| # | Check | Expected |
|---|---|---|
| 1 | `http://karunadudistributors.com/` | 308 → `https://karunadudistributors.com/` |
| 2 | `https://www.karunadudistributors.com/` | 308 → `https://karunadudistributors.com/` **(as of 28 Nov 2026 `www` reaches Vercel but returns 200 instead of redirecting — fix in Vercel, see §2.1)** |
| 3 | `https://karunadudistributors.com/about` | 308 → `/about/` |
| 4 | `https://karunadudistributors.com/index.html` | 308 → `/` |
| 5 | `https://karunadudistributors.com/this-does-not-exist/` | **HTTP 404** with the branded “not on our delivery map” page |
| 6 | `/robots.txt` | 200, contains `Sitemap: https://karunadudistributors.com/sitemap.xml` |
| 7 | `/sitemap.xml` | 200, 24 `<loc>` URLs, all on `https://karunadudistributors.com` |
| 8 | `/favicon.ico`, `/favicon.svg`, `/favicon-96x96.png`, `/apple-touch-icon.png`, `/site.webmanifest` | 200 |
| 9 | View source on any page | `<link rel="canonical" href="https://karunadudistributors.com/...">` (no `www`) |
| 10 | WhatsApp buttons (header, mobile bar, contact card, forms) | open `wa.me/919483269148` with a prefilled message; do **not** press Send unless testing is approved |
| 11 | Call buttons | `tel:+919483269148` / `tel:+918762570137` |
| 12 | No email address or email form anywhere | — |

## 2. Add a Domain property (DNS TXT verification)

A **Domain property** covers `https://`, `http://`, `www` and the apex in one place.

1. Open <https://search.google.com/search-console> → **Add property** → **Domain** → enter `karunadudistributors.com` → Continue.
2. Google shows a TXT record like `google-site-verification=XXXXXXXX`. Copy it.
3. In **Squarespace Domains**: Domains → `karunadudistributors.com` → **DNS** → DNS Settings → **Add record**:
   - Type: `TXT` · Host: `@` · Data/Value: `google-site-verification=XXXXXXXX` · TTL: default → Save.
   - Keep the existing `v=spf1 include:_spf.google.com ~all` TXT record; add the Google record alongside it.
4. Back in Search Console click **Verify**. DNS changes usually take minutes but can take up to 48 hours; if it fails, wait and retry. Never delete the TXT record afterwards — Search Console re-checks it.

### 2.1 Make `www` redirect to the apex (blocker)

History: on 28 Nov 2026 `www` first pointed to a Squarespace “Coming Soon” page; later the same day its DNS was moved to Vercel (`216.198.79.65`, `64.29.17.65`) and it now serves the site with HTTP 200. Canonical tags already point to the apex, but `www` should 308-redirect:

1. Vercel → Project → Settings → **Domains** → `www.karunadudistributors.com` → **Edit** → choose **Redirect to `karunadudistributors.com`** (308 permanent) → Save. (If `www` is not listed, add it and pick the redirect option.)
2. `vercel.json` also has a host-based redirect, but the live deployment does not apply it to `www`; the dashboard setting is the reliable fix.
3. Confirm with `curl -I https://www.karunadudistributors.com/about/` → `308` with `location: https://karunadudistributors.com/about/` (checklist #2).

## 3. Submit the sitemap

1. Search Console → **Sitemaps** → enter `sitemap.xml` → **Submit**.
2. Opening the sitemap in a browser may show “This XML file does not appear to have any style information”. That is normal — it is a machine-readable file.
3. Status meanings:
   - **Success** — Google read it. “Discovered URLs” should be **24**.
   - **Pending** — queued; can stay this way for hours to a few days. Check again later.
   - **Couldn't fetch** — don't assume it's harmless. Check that `https://karunadudistributors.com/sitemap.xml` returns 200 in a private browser window, that robots.txt is not blocking it, that the URL you submitted is on the verified property, and use **URL Inspection → Test live URL** on the sitemap URL. If all pass, resubmit and allow 1–3 days; it often resolves after Google’s next fetch.

## 4. Indexable URLs — exactly 24

All are in the sitemap, self-canonical, `index, follow`.

**English (12)**
- Core: `/`, `/about/`, `/contact/`
- Audiences: `/retailers/`, `/manufacturers/`
- Catalogue: `/products/`, `/products/hydration-coolers/`, `/products/ready-to-cook/`, `/products/accompaniments-dairy/`, `/products/snacks-sweets/`, `/products/baking-dessert/`
- Legal: `/privacy/`

**Kannada (12)** — the same paths under `/kn/`: `/kn/`, `/kn/about/`, `/kn/contact/`, `/kn/retailers/`, `/kn/manufacturers/`, `/kn/products/`, `/kn/products/hydration-coolers/`, `/kn/products/ready-to-cook/`, `/kn/products/accompaniments-dairy/`, `/kn/products/snacks-sweets/`, `/kn/products/baking-dessert/`, `/kn/privacy/`

### Request indexing — priority batches

Use **URL Inspection** → paste the full URL → **Request indexing**. Google limits manual requests per day (roughly 10–12), so work in batches. Requesting indexing is optional — the sitemap is enough — but it can speed up the first crawl.

- **Day 1 (6):** `https://karunadudistributors.com/`, `/products/`, `/retailers/`, `/manufacturers/`, `/contact/`, `/about/`
- **Day 2 (6):** the five `/products/<category>/` pages + `/kn/`
- **Day 3 (6):** `/kn/products/`, `/kn/retailers/`, `/kn/manufacturers/`, `/kn/contact/`, `/kn/about/`, `/privacy/`
- **Later / optional:** the Kannada category pages and `/kn/privacy/` (they will be found via the sitemap and hreflang links).

## 5. Do NOT submit

| URL | Why |
|---|---|
| `/404.html` and any unknown URL | Utility error page: `noindex, follow`, no canonical, returns HTTP 404, not in the sitemap. |
| `https://www.karunadudistributors.com/...` | Non-canonical host; redirects to the apex. |
| `/about` (no slash), `/index.html` | Redirect to the canonical slash URL. |
| `/sitemap.xml`, `/robots.txt`, icons, `/site.webmanifest` | Not pages. Submit the sitemap only under **Sitemaps**. |

There is no thank-you page (the site never had an email form); don't create or submit one.

## 6. Weeks 1–4 follow-up

**Week 1**
- Sitemaps: status **Success**, 24 discovered.
- **Pages** (Indexing) report: expect most URLs under “Discovered/Crawled – currently not indexed” at first; that’s normal for a new site.
- URL Inspection on the homepage: “URL is on Google” or “URL can be indexed”; check **Page indexing → User-declared canonical = Google-selected canonical** (apex URL).
- Set up **Google Business Profile** (business.google.com) for the Varthur address if not done: same name, phone `+91 94832 69148`, website `https://karunadudistributors.com/`, hours Mon–Sat 9:00–20:00 (confirm), category “Wholesaler” / “Food products supplier”. Use the same NAP (name, address, phone) as the website.

**Week 2**
- Pages report: investigate anything under “Not indexed” with reasons other than “Discovered/Crawled – currently not indexed” (e.g. “Duplicate, Google chose different canonical”, “Redirect error”, “Soft 404”).
- **Enhancements**: Breadcrumbs should appear (BreadcrumbList is on every inner page). Fix any errors shown. (FAQ rich results are not used — Google now shows them only for government/health sites.)
- Rich Results Test (<https://search.google.com/test/rich-results>) on `/` and one category page: LocalBusiness/WholesaleStore + BreadcrumbList detected.

**Week 3**
- **Core Web Vitals** report (needs enough Chrome traffic — may say “Not enough data” for a while). Until then use PageSpeed Insights (<https://pagespeed.web.dev/>) on `/` and `/products/` (mobile).
- **Bing Webmaster Tools** (<https://www.bing.com/webmasters>): **Import from Google Search Console** (quickest) or add the site and verify with a DNS record, then submit `https://karunadudistributors.com/sitemap.xml`.

**Week 4**
- **Performance** report: first queries/impressions. Check that brand searches (“Karunadu Distributors”) show the homepage.
- Favicon in results: Google picks up the new favicon only after it recrawls the homepage and the favicon files; it can take **days to weeks**. Requesting homepage indexing does **not** guarantee or directly speed up the favicon change.
- Re-run `npm run lighthouse` against the live URLs and compare with the numbers in the launch report.

## 7. Favicon notes

- Files: `/favicon.ico` (48×48), `/favicon-48x48.png`, `/favicon-96x96.png`, `/favicon.svg`, `/apple-touch-icon.png` (180×180), `/web-app-manifest-192x192.png`, `/web-app-manifest-512x512.png`, `/site.webmanifest` — all linked from `<head>` on every page including the homepage, not blocked by robots.txt.
- Google requires the favicon to be square, at least 48×48, stable URL, and crawlable. All conditions are met once deployed (verify each returns 200 on the live domain).
