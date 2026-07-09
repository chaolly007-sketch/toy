import { getDocument, GlobalWorkerOptions, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { BlockSection, ExtractionResult, Section, TextSection } from "@/types/regdoc";
import { isHeadingText } from "@/lib/toc";
import { extractTableRows } from "@/lib/table-extract";
import { bboxFromPoints, detectBlocks, type Bbox, type DetectedBlock } from "@/lib/pdf-blocks";

if (!GlobalWorkerOptions.workerSrc) {
  GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.mjs",
    import.meta.url
  ).toString();
}

const PDF_MAGIC = "%PDF-";
const FIGURE_CAPTION_PATTERN = /figure\s*\d/i;

/** A line repeating on this many distinct pages is treated as a running header/footer, not content. */
const BOILERPLATE_MIN_PAGES = 3;

function looksLikePdf(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 5));
  return head === PDF_MAGIC;
}

interface RawTextItem {
  text: string;
  x: number;
  y: number;
  width: number;
}

async function readTextItems(page: PDFPageProxy): Promise<RawTextItem[]> {
  const content = await page.getTextContent();
  const items: RawTextItem[] = [];
  for (const item of content.items) {
    if (!("str" in item)) continue;
    const text = item.str.trim();
    if (text.length === 0) continue;
    items.push({ text, x: item.transform[4], y: item.transform[5], width: item.width });
  }
  return items;
}

async function findBoilerplateLines(pdf: PDFDocumentProxy, pages: RawTextItem[][]): Promise<Set<string>> {
  // Too few pages to tell "repeats across the document" apart from "just this short document's content".
  if (pdf.numPages < BOILERPLATE_MIN_PAGES) return new Set();

  const pagesForText = new Map<string, Set<number>>();
  pages.forEach((items, index) => {
    const pageNum = index + 1;
    for (const item of items) {
      if (!pagesForText.has(item.text)) pagesForText.set(item.text, new Set());
      pagesForText.get(item.text)!.add(pageNum);
    }
  });

  const boilerplate = new Set<string>();
  for (const [text, pageSet] of pagesForText) {
    if (pageSet.size >= BOILERPLATE_MIN_PAGES) {
      boilerplate.add(text);
    }
  }
  return boilerplate;
}

type PageItem =
  | { type: "line"; text: string; topY: number }
  | { type: "block"; block: DetectedBlock };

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
  } catch (err) {
    console.warn("capturePageRegion failed", err);
    return { dataUrl: "", suspect: true };
  }
}

function newTextSection(order: number, page: number, heading: string | null): TextSection {
  return {
    id: `sec-${order}`,
    order,
    page,
    kind: "text",
    enHeading: heading,
    enBody: "",
    koBody: "",
    koStatus: "pending",
  };
}

async function buildSections(pdf: PDFDocumentProxy) {
  const pageTextItems: RawTextItem[][] = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    pageTextItems.push(await readTextItems(page));
  }
  const boilerplate = await findBoilerplateLines(pdf, pageTextItems);

  const sections: Section[] = [];
  let hasAnyLine = false;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textItems = pageTextItems[pageNum - 1];
    const contentItems = textItems.filter((it) => !boilerplate.has(it.text));

    const operatorList = await page.getOperatorList();
    const hasFigureCaption = textItems.some((it) => FIGURE_CAPTION_PATTERN.test(it.text));
    const detected = detectBlocks(operatorList, OPS).filter(
      (b) => b.kind !== "image" || hasFigureCaption
    );

    const lineItems: PageItem[] = contentItems.map((it) => ({
      type: "line",
      text: it.text,
      topY: it.y,
    }));
    const blockItems: PageItem[] = detected.map((block) => ({ type: "block", block }));

    const merged = [...lineItems, ...blockItems].sort((a, b) => {
      const ay = a.type === "line" ? a.topY : a.block.topY;
      const by = b.type === "line" ? b.topY : b.block.topY;
      return by - ay;
    });

    for (const item of merged) {
      if (item.type === "line") {
        hasAnyLine = true;
        if (isHeadingText(item.text)) {
          sections.push(newTextSection(sections.length, pageNum, item.text));
          continue;
        }
        const last = sections[sections.length - 1];
        if (!last || last.kind !== "text" || last.page !== pageNum) {
          sections.push(newTextSection(sections.length, pageNum, null));
        }
        const current = sections[sections.length - 1] as TextSection;
        current.enBody = current.enBody ? `${current.enBody} ${item.text}` : item.text;
        continue;
      }

      if (item.block.kind === "table") {
        const tableRows = extractTableRows(contentItems, item.block.bbox);
        const block: BlockSection = {
          id: `sec-${sections.length}`,
          order: sections.length,
          page: pageNum,
          kind: "block",
          blockKind: "table",
          enHeading: null,
          tableRows,
        };
        sections.push(block);
        continue;
      }

      const { dataUrl, suspect } = await capturePageRegion(page, item.block.bbox);
      const block: BlockSection = {
        id: `sec-${sections.length}`,
        order: sections.length,
        page: pageNum,
        kind: "block",
        blockKind: "image",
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
  const imageBlocks = blocks.filter((b): b is Extract<BlockSection, { blockKind: "image" }> => b.blockKind === "image");
  const tableCount = blocks.filter((b) => b.blockKind === "table").length;
  const suspectRegionCount = imageBlocks.filter((b) => b.suspect).length;

  return {
    ok: true,
    document: {
      fileName: file.name,
      sections,
      extractionSummary: {
        titleCount,
        tableCount,
        imageCount: imageBlocks.length,
        suspectRegionCount,
      },
    },
  };
}
