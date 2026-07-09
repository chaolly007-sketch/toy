import type { Section, TranslateResult, Translator } from "@/types/regdoc";
import { toHonorific } from "@/services/honorific";

export const httpTranslator: Translator = {
  async translate(text: string): Promise<TranslateResult> {
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) return { ok: false };

      const data = await res.json();
      if (!data.ok || typeof data.text !== "string") return { ok: false };
      return { ok: true, text: data.text };
    } catch {
      return { ok: false };
    }
  },
};

export async function translateOne(
  section: Section,
  translator: Translator = httpTranslator
): Promise<Section> {
  if (section.kind !== "text") return section;

  const result = await translator.translate(section.enBody);
  if (!result.ok || !result.text) {
    return { ...section, koStatus: "failed" as const };
  }

  return { ...section, koBody: toHonorific(result.text), koStatus: "ok" as const };
}

export async function translateSections(
  sections: Section[],
  translator: Translator = httpTranslator
): Promise<Section[]> {
  return Promise.all(
    sections.map((section) => {
      if (section.kind !== "text" || section.koStatus !== "pending") {
        return section;
      }
      return translateOne(section, translator);
    })
  );
}
