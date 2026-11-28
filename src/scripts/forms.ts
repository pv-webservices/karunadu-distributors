// Enquiry forms -> a prefilled WhatsApp message the visitor reviews and sends themselves.
// No data is stored, logged or sent to any server; the form has no action and never submits.
import { buildWaUrl, validateForm, markField, openWhatsApp, strings } from "./shared";
import { buildMessage, type MessageLine } from "./enquiry-core";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function fieldLabel(form: HTMLFormElement, field: Element): string {
  const explicit = field.getAttribute("data-label");
  if (explicit) return explicit;
  const label = field.id ? form.querySelector(`label[for="${field.id}"]`) : null;
  return (label?.textContent ?? field.getAttribute("name") ?? "").replace("*", "").trim();
}

function collect(form: HTMLFormElement): MessageLine[] {
  return Array.from(form.querySelectorAll<Field>("input, textarea, select"))
    .filter((f) => !f.hasAttribute("data-no-message") && f.type !== "checkbox" && f.type !== "hidden")
    .map((f) => ({ label: fieldLabel(form, f), value: f.value }));
}

export function initForms(): void {
  document.querySelectorAll<HTMLFormElement>("[data-wa-form]").forEach((form) => {
    const clear = (e: Event) => {
      const t = e.target;
      if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement)) return;
      if (t.getAttribute("aria-invalid") === "true") markField(t, "");
    };
    form.addEventListener("input", clear);
    form.addEventListener("change", clear);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = form.querySelector<HTMLElement>("[data-form-status]");
      if (status) status.hidden = true;
      if (!validateForm(form)) return;
      const message = buildMessage(form.dataset.intro ?? "Hello Karunadu Distributors,", collect(form), {
        label: strings().pageLabel,
        value: `${window.location.host}${window.location.pathname}`,
      });
      // Values stay in the form so the visitor can retry or edit.
      openWhatsApp(buildWaUrl(message), status);
    });
  });
}
