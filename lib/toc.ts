import type { Section, TocEntry } from "@/types/regdoc";

const HEADING_PATTERN = /^\d+(\.\d+)*\s+\S/;

export function isHeadingText(text: string): boolean {
  return HEADING_PATTERN.test(text.trim());
}

export function deriveToc(sections: Section[]): TocEntry[] {
  return sections
    .filter((section): section is Section & { enHeading: string } => Boolean(section.enHeading))
    .map((section) => ({ sectionId: section.id, heading: section.enHeading }));
}
