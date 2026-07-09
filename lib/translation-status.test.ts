import { describe, expect, it } from "vitest";
import { countUntranslated } from "@/lib/translation-status";
import type { KoStatus, Section } from "@/types/regdoc";

function text(koStatus: KoStatus): Section {
  return {
    id: `sec-${koStatus}`,
    order: 0,
    page: 1,
    kind: "text",
    enHeading: null,
    enBody: "en",
    koBody: "",
    koStatus,
  };
}

describe("countUntranslated", () => {
  it("counts pending and failed text sections, ignoring ok/manual and block sections", () => {
    const block: Section = {
      id: "block-1",
      order: 0,
      page: 1,
      kind: "block",
      blockKind: "image",
      enHeading: null,
      blockImage: "",
      suspect: false,
    };
    const sections = [text("pending"), text("failed"), text("ok"), text("manual"), block];
    expect(countUntranslated(sections)).toBe(2);
  });

  it("returns 0 when every text section is complete", () => {
    expect(countUntranslated([text("ok"), text("manual")])).toBe(0);
  });
});
