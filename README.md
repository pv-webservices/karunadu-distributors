# Karunadu Distributors — website

Mobile-first static site (Astro 7) for a Bengaluru food, beverage & FMCG distributor. Live domain: **https://karunadudistributors.com/** (apex is canonical; `www` redirects to it).

Enquiries go **only** to the client's WhatsApp (`+91 94832 69148`) and click-to-call numbers. The site has no email address, no email form, no backend and no analytics.

## Pages

| URL | Page |
| --- | --- |
| `/` | Home |
| `/about/` | About Us |
| `/products/` | Products & Brands — catalogue with search + category filters |
| `/products/<category>/` | 5 category pages (hydration-coolers, ready-to-cook, accompaniments-dairy, snacks-sweets, baking-dessert) |
| `/retailers/` | For Retailers — benefits, ordering steps, FAQs, shop enquiry composer |
| `/manufacturers/` | For Manufacturers — offer, van branding, process, FAQs, brand enquiry composer |
| `/contact/` | Contact cards, map, both enquiry composers |
| `/privacy/` | Privacy policy (WhatsApp/Meta hand-off, order list storage, map embed, hosting) |
| `404.html` | Branded 404 (noindex, served with HTTP 404 by Vercel) |

Every page except the 404 also exists in **Kannada** under `/kn/`. Pages carry `hreflang` alternates and the sitemap lists both languages (24 indexable URLs).

## Folder structure

```
docs/                     Project documentation (not deployed)
  GOOGLE-SEARCH-CONSOLE.md  Search Console / indexing guide
  client-reference/         Client-supplied taxonomy sheet and product notes
public/                   Copied as-is into dist/ (deployed)
  favicon.ico, favicon.svg, favicon-48x48.png, favicon-96x96.png, apple-touch-icon.png,
  web-app-manifest-192x192.png, web-app-manifest-512x512.png, site.webmanifest, robots.txt
  images/brand/             Header/footer logo
  images/og/                1200×630 social share image
  images/gen/               Optimised AI-generated product/category images (<id>.webp + <id>-sm.webp)
  images/photos/            Optimised client photos (<id>.webp + <id>-sm.webp)
source-files/             Full-resolution masters — never deployed
  brand/                    Approved master logo (karunadu-logo-master.webp)
  photos/                   Client's original product photos
  generated/                Raw AI image PNGs (git-ignored; keep a backup)
scripts/
  audit-seo.mjs             `npm run audit` — static SEO/link/contact audit of dist/
  lighthouse.mjs            `npm run lighthouse -- <urls>`
  images/                   Image pipelines (brand assets, photos, AI images)
src/
  data/site.ts              Business details + WhatsApp/phone config (single source of truth)
  data/catalog.ts           Categories, sub-categories, products
  i18n/ui.ts                Shared interface text (English + Kannada)
  layouts/Base.astro        <head>: titles, meta, canonical, Open Graph, JSON-LD, icons
  lib/                      Image size resolver, JSON-LD escaping
  scripts/                  Browser code: enquiry composer, order list, reveal
  views/                    Page bodies with their English + Kannada copy
  pages/                    Routes (`/` and `/kn/`), sitemap.xml
tests/
  unit/                     `npm test` — WhatsApp URL, validation, escaping
  e2e/run.mjs               `npm run test:e2e` — browser, axe, responsive, form tests
vercel.json               Redirects, security headers, caching
```

## Contact CTA configuration

All contact details live in `src/data/site.ts`:

- `whatsapp` — the confirmed WhatsApp number as **international digits only** (`919483269148`: country code + number, no `+`, spaces or dashes). Every WhatsApp link is built with `waLink(message)` → `https://wa.me/919483269148?text=<URL-encoded message>`. `waLink` throws at build time if the number is not 10–15 digits, so a wrong number cannot be published silently.
- `phones` — click-to-call numbers (`tel:` uses `+91…`, `display` is what visitors see).
- Prefilled messages are context-specific and live with the page that uses them (e.g. `askMsg` in `src/views/CategoryView.astro` names the category; shared ones such as `waHello`, `waStock`, `vanWa` are in `src/i18n/ui.ts`).

### Enquiry composer (how the forms work)

The retailer/brand forms and the order list are **WhatsApp message composers only**:

1. Fields are validated in the browser (required, 2–80 characters, phone 10–15 digits after removing spaces/dashes/brackets/`+`, consent checkbox). Errors use `aria-invalid` + `aria-describedby`, a summary is announced, and focus moves to the first invalid field. Values are never cleared.
2. On success the message is built from the fields plus the page it came from, and `wa.me` is opened in a new tab from the visitor's click.
3. The status text says WhatsApp should now be open and **nothing is sent until the visitor taps Send in WhatsApp**. A direct WhatsApp link and the phone number are always offered in case the tab did not open (e.g. blocked).
4. Forms have no `action`; nothing is posted, logged or stored. Only the order list's product lines are kept in `localStorage` (no names/phones).
5. Without JavaScript the composer is hidden and a plain WhatsApp link is shown instead.

## Commands

```bash
npm install
npm run dev               # http://127.0.0.1:4321
npm run build             # static output in dist/
npm run check             # Astro/TypeScript type check
npm test                  # unit tests (node:test)
npm run audit             # SEO / link / sitemap / contact audit of dist/ (run after build)
npm run test:e2e          # browser tests on dist/ (uses installed Chrome or Edge; set CHROME_PATH otherwise)
npm run verify            # check + test + build + audit + e2e
npm run lighthouse -- https://karunadudistributors.com/ https://karunadudistributors.com/products/
npm run images:brand      # favicons, manifest icons, header logo, OG image from source-files/brand/
npm run images:prepare    # optimise client photos from source-files/photos/ into public/images/photos/
npm run images:optimize   # re-encode AI images from source-files/generated/ (no API calls)
npm run images:plan       # list AI image tasks (no API calls)
npm run images:generate   # generate missing AI images (needs OPENAI_API_KEY in a local .env — never commit it)
```

The browser tests stub `window.open` and block `wa.me` / WhatsApp hosts, so they never start a real chat, message or call.

## Images

Each image id resolves in this order: AI image (`public/images/gen/`) → real photo (`public/images/photos/`) → illustrated tile. Width/height are read from the WebP headers at build time, so every `<img>` has intrinsic dimensions and accurate `srcset` widths. The hero/LCP image is `loading="eager" fetchpriority="high"`; everything else is lazy.

Only files referenced by the built site are kept in `public/images/`; `npm run audit` warns about unreferenced files. Masters stay in `source-files/`.

## Deploy (Vercel, Git-based)

1. Push to the GitHub repository connected to the Vercel project (`main` → production; verified 28 Nov 2026 — a push to `main` deployed automatically). Vercel runs `npm run build` and serves `dist/` (see `vercel.json`).
2. In Vercel → Project → Settings → Domains, keep `karunadudistributors.com` as the primary domain and add `www.karunadudistributors.com` (redirect to the apex).
3. DNS is at Squarespace Domains; both the apex and `www` already resolve to Vercel. In the Vercel Domains screen set `www` to **Redirect to karunadudistributors.com** (the live `www` currently returns 200 instead of 308).
4. After each deploy, check: `https://karunadudistributors.com/` loads the new version, `https://www.karunadudistributors.com/` 308-redirects to the apex, an unknown URL returns 404, `/sitemap.xml`, `/robots.txt` and `/favicon.ico` return 200.

See `docs/GOOGLE-SEARCH-CONSOLE.md` for indexing steps.
