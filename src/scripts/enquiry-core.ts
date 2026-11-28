// Pure (DOM-free) enquiry logic, shared by the browser scripts and the unit tests.
// Nothing here stores, logs or transmits data: it only validates values and builds a wa.me URL.

export const PHONE_MIN_DIGITS = 10;
export const PHONE_MAX_DIGITS = 15;

/** Strips spaces, dashes, brackets, dots and a leading "+" / "00". Returns digits only. */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim().replace(/^00/, "");
  return trimmed.replace(/[\s().\-+]/g, "");
}

export function isValidPhone(raw: string): boolean {
  const digits = normalizePhone(raw);
  return /^\d+$/.test(digits) && digits.length >= PHONE_MIN_DIGITS && digits.length <= PHONE_MAX_DIGITS;
}

/** Collapses whitespace runs (incl. newlines from autofill/paste) to single spaces. */
export function cleanText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export interface FieldRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  phone?: boolean;
  /** Checkbox that must be ticked. */
  mustBeChecked?: boolean;
}

export type FieldError = "required" | "tooShort" | "tooLong" | "badPhone" | "notChecked" | null;

/** Validates one value. Works for typed, pasted, autofilled or script-set values alike. */
export function validateField(value: string, rule: FieldRule, checked = false): FieldError {
  if (rule.mustBeChecked) return checked ? null : "notChecked";
  const v = cleanText(value);
  if (!v) return rule.required ? "required" : null;
  if (rule.phone) return isValidPhone(v) ? null : "badPhone";
  if (rule.minLength && v.length < rule.minLength) return "tooShort";
  if (rule.maxLength && v.length > rule.maxLength) return "tooLong";
  return null;
}

export interface MessageLine {
  label: string;
  value: string;
}

/** Builds the plain-text message. Empty values are skipped. */
export function buildMessage(intro: string, lines: readonly MessageLine[], context?: MessageLine): string {
  const body = lines
    .map((l) => ({ label: cleanText(l.label), value: cleanText(l.value) }))
    .filter((l) => l.value)
    .map((l) => `${l.label}: ${l.value}`);
  const tail = context && context.value ? ["", `${cleanText(context.label)}: ${cleanText(context.value)}`] : [];
  return [cleanText(intro), "", ...body, ...tail].join("\n");
}

/** https://wa.me/<international digits>?text=<URL-encoded message> */
export function buildWaUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) {
    throw new Error("WhatsApp number must have 10-15 digits");
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
