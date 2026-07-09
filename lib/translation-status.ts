import type { Section } from "@/types/regdoc";

/** Sections still needing a Korean translation before a document is "complete". */
export function countUntranslated(sections: Section[]): number {
  return sections.filter(
    (s) => s.kind === "text" && (s.koStatus === "pending" || s.koStatus === "failed")
  ).length;
}
