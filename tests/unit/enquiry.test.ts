import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, isValidPhone, validateField, buildMessage, buildWaUrl, cleanText } from "../../src/scripts/enquiry-core.ts";
import { jsonLdScript } from "../../src/lib/seo.ts";
import { site, waLink, normalizeWaNumber } from "../../src/data/site.ts";

test("client WhatsApp number is international digits only", () => {
  assert.equal(site.whatsapp, "919483269148");
  assert.match(site.whatsapp, /^\d{10,15}$/);
  assert.equal(normalizeWaNumber("+91 94832-69148"), "919483269148");
});

test("waLink builds a wa.me URL with an encoded message", () => {
  const url = waLink("Hello, I would like to enquire about Goli Soda & Frizz?");
  assert.equal(url, "https://wa.me/919483269148?text=Hello%2C%20I%20would%20like%20to%20enquire%20about%20Goli%20Soda%20%26%20Frizz%3F");
  assert.equal(decodeURIComponent(new URL(url).searchParams.get("text") ?? ""), "Hello, I would like to enquire about Goli Soda & Frizz?");
});

test("waLink rejects an incomplete number instead of publishing a false destination", () => {
  assert.throws(() => waLink("hi", "12345"));
  assert.throws(() => buildWaUrl("+91 1234", "hi"));
});

test("phone normalisation accepts common formats (10-15 digits)", () => {
  assert.equal(normalizePhone(" +91 (98765) 43-210 "), "919876543210");
  assert.equal(normalizePhone("0091 98765 43210"), "919876543210");
  for (const ok of ["9876543210", "+91 98765 43210", "080-2345-6789", "+44 20 7946 0958"]) assert.ok(isValidPhone(ok), ok);
  for (const bad of ["12345", "98765abc10", "+91 98765 43210 12345 6", ""]) assert.ok(!isValidPhone(bad), bad);
});

test("validateField covers required, length, phone and consent rules", () => {
  assert.equal(validateField("", { required: true }), "required");
  assert.equal(validateField("   \n ", { required: true }), "required");
  assert.equal(validateField("", { required: false }), null);
  assert.equal(validateField("A", { required: true, minLength: 2 }), "tooShort");
  assert.equal(validateField("x".repeat(81), { maxLength: 80 }), "tooLong");
  assert.equal(validateField("98765", { required: true, phone: true }), "badPhone");
  assert.equal(validateField("98765 43210", { required: true, phone: true }), null);
  assert.equal(validateField("", { mustBeChecked: true }, false), "notChecked");
  assert.equal(validateField("on", { mustBeChecked: true }, true), null);
});

test("buildMessage skips empty values, collapses whitespace and adds page context", () => {
  const msg = buildMessage(
    "Hello Karunadu Distributors, retail stock enquiry:",
    [
      { label: "Shop name", value: "  Sri   Laxmi\nStores " },
      { label: "Note", value: "" },
      { label: "Area / locality", value: "Whitefield" },
    ],
    { label: "Page", value: "karunadudistributors.com/retailers/" },
  );
  assert.equal(msg, "Hello Karunadu Distributors, retail stock enquiry:\n\nShop name: Sri Laxmi Stores\nArea / locality: Whitefield\n\nPage: karunadudistributors.com/retailers/");
});

test("user text with URL-significant characters round-trips through the WhatsApp URL", () => {
  const msg = buildMessage("Hi", [{ label: "Message", value: "50% off? A&B #1 <b>+</b> ಕನ್ನಡ" }]);
  const url = buildWaUrl("919483269148", msg);
  assert.ok(!/[\s<>#&]/.test(url.split("?text=")[1]));
  assert.equal(new URL(url).searchParams.get("text"), msg);
});

test("cleanText trims and collapses", () => {
  assert.equal(cleanText("  a \t b\n\nc "), "a b c");
});

test("jsonLdScript cannot break out of a script element", () => {
  const out = jsonLdScript({ name: "</script><script>alert(1)</script>", amp: "A & B", sep: "x y" });
  assert.ok(!out.includes("<"));
  assert.ok(!out.includes(">"));
  assert.ok(!out.includes(" "));
  assert.deepEqual(JSON.parse(out), { name: "</script><script>alert(1)</script>", amp: "A & B", sep: "x y" });
});

test("site config has no email address", () => {
  assert.ok(!("email" in site));
  assert.ok(!/@[a-z0-9-]+\.[a-z]/i.test(JSON.stringify(site)));
});
