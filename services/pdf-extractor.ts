import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { ExtractionResult, Section, TextSection } from "@/types/regdoc";
import { isHeadingText } from "@/lib/toc";

if (!GlobalWorkerOptions.workerSrc) {
  GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.mjs",
    import.meta.url
  ).toString();
}

const PDF_MAGIC = "%PDF-";

function looksLikePdf(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 5));
  return head === PDF_MAGIC;
}

interface RawLine {
  text: string;
}

async function extractRawLines(data: Uint8Array): Promise<RawLine[]> {
  const pdf = await getDocument({ data, useWorkerFetch: false }).promise;
  const lines: RawLine[] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const text = item.str.trim();
      if (text.length === 0) continue;
      lines.push({ text });
    }
  }
  return lines;
}

function newSection(order: number, heading: string | null): TextSection {
  return {
    id: `sec-${order}`,
    order,
    kind: "text",
    enHeading: heading,
    enBody: "",
    koBody: "",
    koStatus: "pending",
  };
}

function linesToSections(lines: RawLine[]): Section[] {
  const sections: TextSection[] = [];

  for (const line of lines) {
    if (isHeadingText(line.text)) {
      sections.push(newSection(sections.length, line.text));
      continue;
    }
    if (sections.length === 0) {
      sections.push(newSection(sections.length, null));
    }
    const current = sections[sections.length - 1];
    current.enBody = current.enBody ? `${current.enBody} ${line.text}` : line.text;
  }

  return sections;
}

export async function extractPdf(file: File): Promise<ExtractionResult> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (!file.name.toLowerCase().endsWith(".pdf") || !looksLikePdf(bytes)) {
    return { ok: false, error: { reason: "not-a-pdf" } };
  }

  let lines: RawLine[];
  try {
    lines = await extractRawLines(bytes);
  } catch {
    return { ok: false, error: { reason: "no-text" } };
  }

  if (lines.length === 0) {
    return { ok: false, error: { reason: "no-text" } };
  }

  const sections = linesToSections(lines);
  const titleCount = sections.filter((s) => s.enHeading).length;

  return {
    ok: true,
    document: {
      fileName: file.name,
      sections,
      extractionSummary: {
        titleCount,
        tableCount: 0,
        imageCount: 0,
        suspectRegionCount: 0,
      },
    },
  };
}
