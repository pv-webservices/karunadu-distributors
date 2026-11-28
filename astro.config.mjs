import { defineConfig } from "astro/config";

// Canonical origin: the apex domain (served by Vercel). Keep in sync with SITE_URL in src/data/site.ts.
const site = "https://karunadudistributors.com";

export default defineConfig({
  site,
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "auto" },
});
