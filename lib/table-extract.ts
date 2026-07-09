import type { Bbox } from "@/lib/pdf-blocks";

export interface PositionedText {
  x: number;
  y: number;
  width: number;
  text: string;
}

const ROW_TOLERANCE = 3;
const COLUMN_GAP_THRESHOLD = 8;

/**
 * Groups text items that fall inside a table's bbox into rows/cells using
 * y-proximity (rows) and x-gap (columns) — a pragmatic approximation, not a
 * true PDF table-structure parser. Good enough to render a real <table> from
 * a table-shaped region instead of a screenshot.
 */
export function extractTableRows(items: PositionedText[], bbox: Bbox): string[][] {
  const margin = 1;
  const inBox = items.filter(
    (it) =>
      it.text.length > 0 &&
      it.x >= bbox.x - margin &&
      it.x <= bbox.x + bbox.width + margin &&
      it.y >= bbox.y - margin &&
      it.y <= bbox.y + bbox.height + margin
  );

  const rows: PositionedText[][] = [];
  for (const item of inBox) {
    const row = rows.find((r) => Math.abs(r[0].y - item.y) <= ROW_TOLERANCE);
    if (row) row.push(item);
    else rows.push([item]);
  }
  rows.sort((a, b) => b[0].y - a[0].y);

  return rows.map((row) => {
    const sorted = [...row].sort((a, b) => a.x - b.x);
    const cells: string[] = [];
    let current = "";
    let lastEndX = -Infinity;

    for (const item of sorted) {
      if (current && item.x - lastEndX > COLUMN_GAP_THRESHOLD) {
        cells.push(current);
        current = "";
      }
      current = current ? `${current} ${item.text}` : item.text;
      lastEndX = item.x + item.width;
    }
    if (current) cells.push(current);
    return cells;
  });
}
