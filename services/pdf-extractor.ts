import { getDocument, GlobalWorkerOptions, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { BlockSection, ExtractionResult, Section, TextSection } from "@/types/regdoc";
import { isHeadingText } from "@/lib/toc";
import { bboxFromPoints, detectBlocks, type Bbox, type DetectedBlock } from "@/lib/pdf-blocks";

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

type PageItem =
  | { type: "line"; text: string; topY: number }
  | { type: "block"; block: DetectedBlock };

async function collectPageItems(page: PDFPageProxy): Promise<PageItem[]> {
  const content = await page.getTextContent();
  const lines: PageItem[] = [];
  for (const item of content.items) {
    if (!("str" in item)) continue;
    const text = item.str.trim();
    if (text.length === 0) continue;
    lines.push({ type: "line", text, topY: item.transform[5] });
  }

  const operatorList = await page.getOperatorList();
  const blocks = detectBlocks(operatorList, OPS);
  const blockItems: PageItem[] = blocks.map((block) => ({ type: "block", block }));

  return [...lines, ...blockItems].sort((a, b) => {
    const ay = a.type === "line" ? a.topY : a.block.topY;
    const by = b.type === "line" ? b.topY : b.block.topY;
    return by - ay;
  });
}

function toCanvasBbox(bbox: Bbox, page: PDFPageProxy, scale: number) {
  const viewport = page.getViewport({ scale });
  const corners: Array<[number, number]> = [
    [bbox.x, bbox.y],
    [bbox.x + bbox.width, bbox.y],
    [bbox.x + bbox.width, bbox.y + bbox.height],
    [bbox.x, bbox.y + bbox.height],
  ].map(([x, y]) => viewport.convertToViewportPoint(x, y) as [number, number]);
  return { bbox: bboxFromPoints(corners), viewport };
}

/**
 * Captures a page region as an image. Gracefully degrades (suspect=true, empty
 * image) when canvas 2D rendering isn't available in the current runtime —
 * e.g. under jsdom, which has no native canvas backend. Real browsers support
 * this natively, so capture only fails headlessly, not in the shipped app.
 */
async function capturePageRegion(
  page: PDFPageProxy,
  bbox: Bbox
): Promise<{ dataUrl: string; suspect: boolean }> {
  try {
    const doc = globalThis.document;
    if (!doc) return { dataUrl: "", suspect: true };

    const scale = 2;
    const { bbox: canvasBbox, viewport } = toCanvasBbox(bbox, page, scale);

    const pageCanvas = doc.createElement("canvas") as HTMLCanvasElement;
    pageCanvas.width = Math.ceil(viewport.width);
    pageCanvas.height = Math.ceil(viewport.height);
    const pageCtx = pageCanvas.getContext("2d");
    if (!pageCtx) return { dataUrl: "", suspect: true };

    await page.render({ canvas: pageCanvas, canvasContext: pageCtx, viewport }).promise;

    const cropCanvas = doc.createElement("canvas") as HTMLCanvasElement;
    cropCanvas.width = Math.max(1, Math.ceil(canvasBbox.width));
    cropCanvas.height = Math.max(1, Math.ceil(canvasBbox.height));
    const cropCtx = cropCanvas.getContext("2d");
    if (!cropCtx) return { dataUrl: "", suspect: true };

    cropCtx.drawImage(
      pageCanvas,
      canvasBbox.x,
      canvasBbox.y,
      canvasBbox.width,
      canvasBbox.height,
      0,
      0,
      canvasBbox.width,
      canvasBbox.height
    );
    return { dataUrl: cropCanvas.toDataURL(), suspect: false };
  } catch {
    return { dataUrl: "", suspect: true };
  }
}

function newTextSection(order: number, heading: string | null): TextSection {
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

async function buildSections(pdf: import("pdfjs-dist/legacy/build/pdf.mjs").PDFDocumentProxy) {
  const sections: Section[] = [];
  let hasAnyLine = false;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const items = await collectPageItems(page);

    for (const item of items) {
      if (item.type === "line") {
        hasAnyLine = true;
        if (isHeadingText(item.text)) {
          sections.push(newTextSection(sections.length, item.text));
          continue;
        }
        const last = sections[sections.length - 1];
        if (!last || last.kind !== "text") {
          sections.push(newTextSection(sections.length, null));
        }
        const current = sections[sections.length - 1] as TextSection;
        current.enBody = current.enBody ? `${current.enBody} ${item.text}` : item.text;
        continue;
      }

      const { dataUrl, suspect } = await capturePageRegion(page, item.block.bbox);
      const block: BlockSection = {
        id: `sec-${sections.length}`,
        order: sections.length,
        kind: "block",
        blockKind: item.block.kind,
        enHeading: null,
        blockImage: dataUrl,
        suspect,
      };
      sections.push(block);
    }
  }

  return { sections, hasAnyLine };
}

export async function extractPdf(file: File): Promise<ExtractionResult> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (!file.name.toLowerCase().endsWith(".pdf") || !looksLikePdf(bytes)) {
    return { ok: false, error: { reason: "not-a-pdf" } };
  }

  let sections: Section[];
  let hasAnyLine: boolean;
  try {
    const pdf = await getDocument({ data: bytes, useWorkerFetch: false }).promise;
    ({ sections, hasAnyLine } = await buildSections(pdf));
  } catch {
    return { ok: false, error: { reason: "no-text" } };
  }

  if (!hasAnyLine) {
    return { ok: false, error: { reason: "no-text" } };
  }

  const titleCount = sections.filter((s) => s.enHeading).length;
  const blocks = sections.filter((s): s is BlockSection => s.kind === "block");
  const imageCount = blocks.filter((b) => b.blockKind === "image").length;
  const tableCount = blocks.filter((b) => b.blockKind === "table").length;
  const suspectRegionCount = blocks.filter((b) => b.suspect).length;

  return {
    ok: true,
    document: {
      fileName: file.name,
      sections,
      extractionSummary: {
        titleCount,
        tableCount,
        imageCount,
        suspectRegionCount,
      },
    },
  };
}
