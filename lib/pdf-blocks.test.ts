import { describe, expect, it } from "vitest";
import { detectBlocks, TABLE_RECT_THRESHOLD } from "@/lib/pdf-blocks";

const OPS = {
  save: 1,
  restore: 2,
  transform: 3,
  constructPath: 4,
  paintImageXObject: 5,
  paintInlineImageXObject: 6,
};

describe("detectBlocks", () => {
  it("detects one image block from a paintImageXObject under a scale transform", () => {
    const operatorList = {
      fnArray: [OPS.save, OPS.transform, OPS.paintImageXObject, OPS.restore],
      argsArray: [[], [100, 0, 0, 50, 10, 20], [], []],
    };

    const blocks = detectBlocks(operatorList, OPS);

    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe("image");
    expect(blocks[0].bbox).toEqual({ x: 10, y: 20, width: 100, height: 50 });
  });

  it("groups a grid of stroked constructPath rectangles into a single table block once past the threshold", () => {
    const rectMinMax = Array.from({ length: TABLE_RECT_THRESHOLD }, (_, i) => [i * 10, 0, i * 10 + 8, 8]);
    const operatorList = {
      fnArray: rectMinMax.map(() => OPS.constructPath),
      argsArray: rectMinMax.map((minMax) => [20 /* stroke */, [], minMax]),
    };

    const blocks = detectBlocks(operatorList, OPS);

    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe("table");
  });

  it("ignores stroked paths below the table threshold", () => {
    const rectMinMax = Array.from({ length: TABLE_RECT_THRESHOLD - 1 }, (_, i) => [i * 10, 0, i * 10 + 8, 8]);
    const operatorList = {
      fnArray: rectMinMax.map(() => OPS.constructPath),
      argsArray: rectMinMax.map((minMax) => [20, [], minMax]),
    };

    expect(detectBlocks(operatorList, OPS)).toHaveLength(0);
  });

  it("ignores constructPath calls with no minMax (deferred path building)", () => {
    const operatorList = {
      fnArray: [OPS.constructPath],
      argsArray: [[20, [], undefined]],
    };

    expect(detectBlocks(operatorList, OPS)).toHaveLength(0);
  });
});
