export interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export const IDENTITY: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

export function multiply(m: Matrix, n: Matrix): Matrix {
  return {
    a: m.a * n.a + m.b * n.c,
    b: m.a * n.b + m.b * n.d,
    c: m.c * n.a + m.d * n.c,
    d: m.c * n.b + m.d * n.d,
    e: m.e * n.a + m.f * n.c + n.e,
    f: m.e * n.b + m.f * n.d + n.f,
  };
}

export function applyToPoint(m: Matrix, x: number, y: number): [number, number] {
  return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
}

export interface Bbox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function bboxFromPoints(points: Array<[number, number]>): Bbox {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function unionBbox(boxes: Bbox[]): Bbox {
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** Minimum stroked/filled rectangles on a page before we treat them as a table grid. */
export const TABLE_RECT_THRESHOLD = 4;

export interface DetectedBlock {
  kind: "image" | "table";
  bbox: Bbox;
  /** Top-most y in PDF (bottom-up) page space, used to order blocks against text lines. */
  topY: number;
}

interface OperatorListLike {
  fnArray: number[];
  argsArray: unknown[][];
}

interface PdfOps {
  save: number;
  restore: number;
  transform: number;
  constructPath: number;
  paintImageXObject: number;
  paintInlineImageXObject: number;
}

/**
 * pdfjs never emits a standalone "draw a rectangle" op — the PDF `re`
 * operator is lowered to a constructPath call whose 3rd argument (minMax) is
 * the path's bounding box in local (pre-CTM) space. That's exactly the
 * signal we need: any stroked/filled path is a rect-like candidate, and a
 * page dense with them (>= TABLE_RECT_THRESHOLD) reads as a table grid.
 */
export function detectBlocks(operatorList: OperatorListLike, ops: PdfOps): DetectedBlock[] {
  const { fnArray, argsArray } = operatorList;
  const stack: Matrix[] = [];
  let ctm: Matrix = IDENTITY;
  const blocks: DetectedBlock[] = [];
  const rectBboxes: Bbox[] = [];

  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    const args = argsArray[i];

    if (fn === ops.save) {
      stack.push(ctm);
    } else if (fn === ops.restore) {
      ctm = stack.pop() ?? IDENTITY;
    } else if (fn === ops.transform) {
      const [a, b, c, d, e, f] = args as number[];
      ctm = multiply({ a, b, c, d, e, f }, ctm);
    } else if (fn === ops.paintImageXObject || fn === ops.paintInlineImageXObject) {
      const corners: Array<[number, number]> = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ].map(([x, y]) => applyToPoint(ctm, x, y));
      const bbox = bboxFromPoints(corners);
      blocks.push({ kind: "image", bbox, topY: bbox.y + bbox.height });
    } else if (fn === ops.constructPath) {
      const minMax = (args as [number, unknown, number[] | undefined])[2];
      if (!minMax) continue;
      const [minX, minY, maxX, maxY] = minMax;
      const corners: Array<[number, number]> = [
        [minX, minY],
        [maxX, minY],
        [maxX, maxY],
        [minX, maxY],
      ].map(([px, py]) => applyToPoint(ctm, px, py));
      rectBboxes.push(bboxFromPoints(corners));
    }
  }

  if (rectBboxes.length >= TABLE_RECT_THRESHOLD) {
    const bbox = unionBbox(rectBboxes);
    blocks.push({ kind: "table", bbox, topY: bbox.y + bbox.height });
  }

  return blocks;
}
