/**
 * Escapes XML special characters and strips XML 1.0 illegal control characters
 * so generated OWPML (.hwpx) files never trigger corruption warnings in Hancom Hangul.
 */
export function escapeXml(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return "";
  const str = String(input);
  // Remove XML 1.0 forbidden control characters (0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F)
  // eslint-disable-next-line no-control-regex
  const cleaned = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  return cleaned
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Normalizes line endings and splits multi-line text into individual paragraph strings.
 */
export function splitLines(input: string | null | undefined): string[] {
  if (!input) return [""];
  const normalized = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  return lines.length > 0 ? lines : [""];
}

/**
 * Sanitizes a string for safe cross-platform download filenames.
 */
export function sanitizeFilenameSegment(name: string): string {
  return name
    .trim()
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 60) || "현장체험학습";
}
