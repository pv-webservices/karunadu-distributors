const LINE_SEP = String.fromCharCode(0x2028);
const PARA_SEP = String.fromCharCode(0x2029);
const BACKSLASH = String.fromCharCode(0x5c);

/**
 * Serialises data for an inline <script> block (JSON-LD or JSON config).
 * Escapes "<", ">" and "&" plus the JS line separators so the content can never close the
 * <script> element or be parsed as HTML, whatever text the data contains.
 */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data)
    .split("<").join(`${BACKSLASH}u003c`)
    .split(">").join(`${BACKSLASH}u003e`)
    .split("&").join(`${BACKSLASH}u0026`)
    .split(LINE_SEP).join(`${BACKSLASH}u2028`)
    .split(PARA_SEP).join(`${BACKSLASH}u2029`);
}
