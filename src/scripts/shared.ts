import { site } from "../data/site";
import type { ClientStrings } from "../i18n/ui";
import { buildWaUrl as buildUrl, validateField, type FieldError, type FieldRule } from "./enquiry-core";

let cached: ClientStrings | null = null;
/** Language strings injected by the layout (#i18n-client). */
export function strings(): ClientStrings {
  if (cached) return cached;
  const node = document.getElementById("i18n-client");
  cached = JSON.parse(node?.textContent ?? "{}") as ClientStrings;
  return cached;
}

/** Replace {key} placeholders. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

export function buildWaUrl(message: string): string {
  return buildUrl(site.whatsapp, message);
}

let toastTimer = 0;
export function showToast(text: string): void {
  const toast = document.querySelector<HTMLElement>("[data-toast]");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("is-on");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-on"), 2200);
}

export function readField(form: HTMLFormElement, name: string): string {
  const field = form.elements.namedItem(name);
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) {
    return field.value.replace(/\s+/g, " ").trim();
  }
  return "";
}

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function ruleFor(field: Field): FieldRule {
  const isCheckbox = field instanceof HTMLInputElement && field.type === "checkbox";
  const min = Number(field.getAttribute("minlength") ?? 0);
  const max = Number(field.getAttribute("maxlength") ?? 0);
  return {
    required: field.required,
    mustBeChecked: isCheckbox && field.required,
    phone: field instanceof HTMLInputElement && field.type === "tel",
    minLength: min || undefined,
    maxLength: max || undefined,
  };
}

function errorText(err: Exclude<FieldError, null>, field: Field): string {
  const t = strings();
  switch (err) {
    case "required": return t.required;
    case "badPhone": return t.badPhone;
    case "notChecked": return t.consentRequired;
    case "tooShort": return fmt(t.tooShort, { n: field.getAttribute("minlength") ?? "" });
    case "tooLong": return fmt(t.tooLong, { n: field.getAttribute("maxlength") ?? "" });
  }
}

function setDescribedBy(field: Field, id: string, on: boolean): void {
  const ids = new Set((field.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
  if (on) ids.add(id);
  else ids.delete(id);
  if (ids.size) field.setAttribute("aria-describedby", [...ids].join(" "));
  else field.removeAttribute("aria-describedby");
}

/** Shows or clears one field's error. Values are never changed. */
export function markField(field: Field, message: string): void {
  const wrap = field.closest(".field");
  const errId = `${field.id}-err`;
  let hint = wrap?.querySelector<HTMLElement>(".field__err") ?? null;
  if (message && wrap && !hint) {
    hint = document.createElement("span");
    hint.className = "field__err";
    hint.id = errId;
    wrap.append(hint);
  }
  if (hint) hint.textContent = message;
  wrap?.classList.toggle("is-invalid", Boolean(message));
  field.setAttribute("aria-invalid", message ? "true" : "false");
  setDescribedBy(field, errId, Boolean(message));
}

/**
 * Validates every field (typed, pasted, autofilled or script-set values), marks errors with
 * aria-invalid + aria-describedby, fills the form's error summary and focuses the first invalid field.
 */
export function validateForm(form: HTMLFormElement): boolean {
  const fields = Array.from(form.querySelectorAll<Field>("input, textarea, select")).filter((f) => !f.disabled && f.type !== "hidden");
  let firstInvalid: Field | null = null;
  let count = 0;
  for (const field of fields) {
    const checked = field instanceof HTMLInputElement && field.checked;
    const err = validateField(field.value, ruleFor(field), checked);
    markField(field, err ? errorText(err, field) : "");
    if (err) {
      count += 1;
      firstInvalid ??= field;
    }
  }
  const summary = form.querySelector<HTMLElement>("[data-form-summary]");
  if (summary) {
    summary.hidden = count === 0;
    summary.textContent = count === 0 ? "" : fmt(count === 1 ? strings().summaryOne : strings().summaryMany, { n: count });
  }
  firstInvalid?.focus();
  return count === 0;
}

/**
 * Opens the WhatsApp chat in a new tab from the user's click. It cannot know whether the
 * message is sent, so the status only explains the next step and always offers a direct link
 * and a phone number in case the tab did not open.
 */
export function openWhatsApp(url: string, status: HTMLElement | null): void {
  let opened: Window | null = null;
  try {
    opened = window.open(url, "_blank");
    if (opened) opened.opener = null;
  } catch {
    opened = null;
  }
  if (!status) {
    if (!opened) window.location.href = url;
    return;
  }
  const t = strings();
  status.replaceChildren();
  status.classList.toggle("is-warn", !opened);
  const lead = document.createElement("p");
  lead.textContent = opened ? t.waOpened : t.waBlocked;
  const actions = document.createElement("p");
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className = "status__link";
  link.textContent = t.waDirect;
  const call = document.createElement("a");
  call.href = `tel:${site.phones[0].tel}`;
  call.className = "status__link";
  call.textContent = fmt(t.waCall, { phone: site.phones[0].display });
  actions.append(link, document.createTextNode(" · "), call);
  status.append(lead, actions);
  status.hidden = false;
}
