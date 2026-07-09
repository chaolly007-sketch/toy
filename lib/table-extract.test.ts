import { describe, expect, it } from "vitest";
import { extractTableRows } from "@/lib/table-extract";

describe("extractTableRows", () => {
  it("groups items into rows by y-proximity and columns by x-gap", () => {
    const items = [
      { x: 0, y: 20, width: 20, text: "Name" },
      { x: 50, y: 20, width: 20, text: "Status" },
      { x: 0, y: 10, width: 20, text: "Alice" },
      { x: 50, y: 10, width: 20, text: "OK" },
    ];
    const rows = extractTableRows(items, { x: 0, y: 0, width: 100, height: 30 });

    expect(rows).toEqual([
      ["Name", "Status"],
      ["Alice", "OK"],
    ]);
  });

  it("merges adjacent items with a small x-gap into one cell", () => {
    const items = [
      { x: 0, y: 10, width: 10, text: "Hello" },
      { x: 11, y: 10, width: 10, text: "world" },
      { x: 60, y: 10, width: 10, text: "OK" },
    ];
    const rows = extractTableRows(items, { x: 0, y: 0, width: 100, height: 20 });
    expect(rows).toEqual([["Hello world", "OK"]]);
  });

  it("ignores items outside the bbox", () => {
    const items = [
      { x: 0, y: 10, width: 10, text: "inside" },
      { x: 500, y: 10, width: 10, text: "outside" },
    ];
    const rows = extractTableRows(items, { x: 0, y: 0, width: 50, height: 20 });
    expect(rows).toEqual([["inside"]]);
  });
});
