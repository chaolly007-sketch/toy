import { describe, expect, it } from "vitest";
import { translateSections } from "@/services/translator";
import type { Section, Translator } from "@/types/regdoc";

function textSection(overrides: Partial<Section> = {}): Section {
  return {
    id: "sec-0",
    order: 0,
    page: 1,
    kind: "text",
    enHeading: "4 Provisions",
    enBody: "All devices shall use unique passwords.",
    koBody: "",
    koStatus: "pending",
    ...overrides,
  } as Section;
}

describe("translateSections", () => {
  it("fills koBody and marks koStatus ok for a successful translation", async () => {
    const stub: Translator = {
      translate: async (text) => ({ ok: true, text: `[KO] ${text}` }),
    };

    const [result] = await translateSections([textSection()], stub);

    expect(result.kind).toBe("text");
    if (result.kind !== "text") return;
    expect(result.koBody).toBe("[KO] All devices shall use unique passwords.");
    expect(result.koStatus).toBe("ok");
  });

  it("normalizes the translated sentence ending to the polite (경어체) form", async () => {
    const stub: Translator = {
      translate: async () => ({ ok: true, text: "모든 장치는 고유한 비밀번호를 사용해야 한다." }),
    };

    const [result] = await translateSections([textSection()], stub);
    expect(result.kind).toBe("text");
    if (result.kind !== "text") return;
    expect(result.koBody).toBe("모든 장치는 고유한 비밀번호를 사용해야 합니다.");
  });

  it("leaves block sections untouched", async () => {
    const block: Section = {
      id: "sec-1",
      order: 1,
      page: 1,
      kind: "block",
      blockKind: "image",
      enHeading: null,
      blockImage: "data:image/png;base64,abc",
      suspect: false,
    };
    const stub: Translator = { translate: async () => ({ ok: true, text: "should not be called" }) };

    const [result] = await translateSections([block], stub);
    expect(result).toEqual(block);
  });

  it("marks koStatus failed when the translator reports failure", async () => {
    const stub: Translator = { translate: async () => ({ ok: false }) };

    const [result] = await translateSections([textSection()], stub);
    expect(result.kind).toBe("text");
    if (result.kind !== "text") return;
    expect(result.koStatus).toBe("failed");
    expect(result.koBody).toBe("");
  });
});
