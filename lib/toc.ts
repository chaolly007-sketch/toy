const HEADING_PATTERN = /^\d+(\.\d+)*\s+\S/;

export function isHeadingText(text: string): boolean {
  return HEADING_PATTERN.test(text.trim());
}
