/**
 * Treat all AI output (and selected text) as untrusted.
 * We render with React (auto-escaped), and additionally strip control
 * characters and cap length so nothing weird can reach the DOM.
 */
export function sanitizeOutput(input: string, maxLen = 20000): string {
  if (typeof input !== "string") return "";
  // eslint-disable-next-line no-control-regex
  const cleaned = input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  return cleaned.slice(0, maxLen);
}

export function isSafeUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
