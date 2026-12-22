// Single source of truth for business details. Update here and every page (both languages) follows.
import type { L, Lang } from "../i18n";

/** Canonical origin. The apex domain is served by Vercel; www redirects here (see vercel.json). */
export const SITE_URL = "https://karunadudistributors.com";

export const site = {
  name: "Karunadu Distributors",
  nameKn: "ಕರುನಾಡು ಡಿಸ್ಟ್ರಿಬ್ಯೂಟರ್ಸ್",
  tagline: { en: "Connecting brands to every store", kn: "ಪ್ರತಿ ಅಂಗಡಿಗೂ ಬ್ರ್ಯಾಂಡ್‌ಗಳ ಸಂಪರ್ಕ" } satisfies L,
  segments: { en: "Food • Beverages • FMCG", kn: "ಆಹಾರ • ಪಾನೀಯ • FMCG" } satisfies L,
  description: {
    en: "Bengaluru distributor of food, beverage and FMCG brands, supplying supermarkets, kirana stores and wholesalers across Karnataka. Enquire on WhatsApp.",
    kn: "ಬೆಂಗಳೂರಿನ ಆಹಾರ, ಪಾನೀಯ ಮತ್ತು FMCG ವಿತರಕರು. ಕರ್ನಾಟಕದಾದ್ಯಂತ ಸೂಪರ್‌ಮಾರ್ಕೆಟ್, ಕಿರಾಣಿ ಅಂಗಡಿ ಮತ್ತು ಸಗಟು ವ್ಯಾಪಾರಿಗಳಿಗೆ ಪೂರೈಕೆ. ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ವಿಚಾರಿಸಿ.",
  } satisfies L,
  phones: [
    { display: "+91 94832 69148", tel: "+919483269148" },
    { display: "+91 87625 70137", tel: "+918762570137" },
  ],
  // Confirmed client WhatsApp number: international digits only (country code 91, no "+", spaces or dashes).
  whatsapp: "919483269148",
  // Social links shown as icons in the footer. `icon` is a name from components/Icon.astro.
  social: [
    { name: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/posts/karunadu_available-for-bengaluru-activity-7533431982685364225-0_aS" },
    { name: "Instagram", icon: "instagram", url: "https://www.instagram.com/karunadu_distributors" },
  ],
  // Statutory registrations shown in the footer and structured data.
  gstin: "29CQZPS8713H1ZR",
  fssai: "21226009005490",
  address: {
    line1: { en: "Madhura Nagar 3rd Stage, Varthur", kn: "ಮಧುರ ನಗರ 3ನೇ ಹಂತ, ವರ್ತೂರು" } satisfies L,
    city: { en: "Bengaluru", kn: "ಬೆಂಗಳೂರು" } satisfies L,
    state: { en: "Karnataka", kn: "ಕರ್ನಾಟಕ" } satisfies L,
    pin: "560087",
    // Plain-English values for structured data and map lookups.
    streetEn: "Madhura Nagar 3rd Stage, Varthur",
  },
  hours: { en: "Mon – Sat, 9:00 AM – 8:00 PM", kn: "ಸೋಮ – ಶನಿ, ಬೆಳಿಗ್ಗೆ 9:00 – ರಾತ್ರಿ 8:00" } satisfies L,
  mapsQuery: "Madhura Nagar 3rd Stage, Varthur, Bengaluru, Karnataka 560087",
  // Exact Google Maps pin for the Varthur hub.
  geo: { lat: 12.9388909, lng: 77.7660651 },
  mapsLink: "https://maps.app.goo.gl/jj3rJC2NiPcGTpdr5",
  serviceAreas: {
    en: ["Whitefield & Varthur", "Marathahalli & Bellandur", "Sarjapur Road & HSR Layout", "Electronic City", "KR Puram & Mahadevapura", "Bengaluru Urban & Rural", "Growing Karnataka network"],
    kn: ["ವೈಟ್‌ಫೀಲ್ಡ್ & ವರ್ತೂರು", "ಮಾರತ್ತಹಳ್ಳಿ & ಬೆಳ್ಳಂದೂರು", "ಸರ್ಜಾಪುರ ರಸ್ತೆ & ಎಚ್‌ಎಸ್‌ಆರ್ ಲೇಔಟ್", "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ", "ಕೆ.ಆರ್. ಪುರಂ & ಮಹದೇವಪುರ", "ಬೆಂಗಳೂರು ನಗರ & ಗ್ರಾಮಾಂತರ", "ಬೆಳೆಯುತ್ತಿರುವ ಕರ್ನಾಟಕ ಜಾಲ"],
  } satisfies L<string[]>,
  stats: [
    { value: { en: "Growing Network", kn: "ಬೆಳೆಯುತ್ತಿರುವ ಜಾಲ" }, label: { en: "Retailers across Bengaluru", kn: "ಬೆಂಗಳೂರಿನಾದ್ಯಂತ ಅಂಗಡಿಗಳು" } },
    { value: { en: "Multi-Category", kn: "ಬಹು-ವಿಭಾಗ" }, label: { en: "Food, beverage & FMCG", kn: "ಆಹಾರ, ಪಾನೀಯ & FMCG" } },
    { value: { en: "Local Logistics", kn: "ಸ್ಥಳೀಯ ಸಾಗಣೆ" }, label: { en: "Neighbourhood delivery routes", kn: "ನೆರೆಹೊರೆಯ ಡೆಲಿವರಿ ಮಾರ್ಗಗಳು" } },
    { value: { en: "Flexible Delivery", kn: "ಅನುಕೂಲಕರ ಡೆಲಿವರಿ" }, label: { en: "Slots that suit your shop", kn: "ನಿಮ್ಮ ಅಂಗಡಿಗೆ ತಕ್ಕ ಸಮಯ" } },
    { value: { en: "Bengaluru First", kn: "ಮೊದಲು ಬೆಂಗಳೂರು" }, label: { en: "Growing across Karnataka", kn: "ಕರ್ನಾಟಕದತ್ತ ವಿಸ್ತರಣೆ" } },
  ] satisfies Array<{ value: L; label: L }>,
} as const;

export const nav = [
  { href: "/", label: { en: "Home", kn: "ಮುಖಪುಟ" } },
  { href: "/about/", label: { en: "About Us", kn: "ನಮ್ಮ ಬಗ್ಗೆ" } },
  { href: "/products/", label: { en: "Products & Brands", kn: "ಉತ್ಪನ್ನಗಳು" } },
  { href: "/retailers/", label: { en: "For Retailers", kn: "ಅಂಗಡಿಗಳಿಗೆ" } },
  { href: "/manufacturers/", label: { en: "For Manufacturers", kn: "ತಯಾರಕರಿಗೆ" } },
  { href: "/contact/", label: { en: "Contact", kn: "ಸಂಪರ್ಕಿಸಿ" } },
] as const;

/** Keeps only digits, so "+91 94832-69148" becomes "919483269148". */
export function normalizeWaNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

/** https://wa.me/<digits>?text=<encoded message>. Opens the chat with the text prefilled; nothing is sent until the visitor taps Send. */
export function waLink(message: string, number: string = site.whatsapp): string {
  const digits = normalizeWaNumber(number);
  if (digits.length < 10 || digits.length > 15) throw new Error(`WhatsApp number must have 10-15 digits, got "${number}"`);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Google Maps embed URL centred on the hub pin, with labels in the page language. */
export function mapEmbedUrl(lang: Lang): string {
  const { lat, lng } = site.geo;
  return `https://www.google.com/maps?q=${lat},${lng}&z=17&hl=${lang}&output=embed`;
}

export function fullAddress(lang: Lang): string {
  const a = site.address;
  return `${a.line1[lang]}, ${a.city[lang]}, ${a.state[lang]} – ${a.pin}`;
}
