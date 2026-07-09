import { describe, expect, it } from "vitest";
import { deriveToc, isHeadingText } from "@/lib/toc";
import type { TextSection } from "@/types/regdoc";

describe("isHeadingText", () => {
  it("matches numbered clause headings", () => {
    expect(isHeadingText("4.1 No universal default passwords")).toBe(true);
    expect(isHeadingText("4 Cyber security provisions")).toBe(true);
  });

  it("rejects unnumbered body text", () => {
    expect(isHeadingText("This document specifies provisions")).toBe(false);
  });
});

describe("deriveToc", () => {
  it("includes only sections with a heading, in order", () => {
    const sections: TextSection[] = [
      { id: "a", order: 0, kind: "text", enHeading: "1 Scope", enBody: "", koBody: "", koStatus: "pending" },
      { id: "b", order: 1, kind: "text", enHeading: null, enBody: "body", koBody: "", koStatus: "pending" },
      { id: "c", order: 2, kind: "text", enHeading: "2 References", enBody: "", koBody: "", koStatus: "pending" },
    ];
    expect(deriveToc(sections)).toEqual([
      { sectionId: "a", heading: "1 Scope" },
      { sectionId: "c", heading: "2 References" },
    ]);
  });
});
