export function mask(input: string): string {
  return input
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\b(?:\+91[\s-]?)?\d{10}\b/g, "[phone]")
    .replace(/\b\d{5}\s?\d{5}\b/g, "[phone]");
}
