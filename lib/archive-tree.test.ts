import { describe, expect, it } from "vitest";
import { buildArchiveTree } from "@/lib/archive-tree";
import type { RegDocument } from "@/types/regdoc";

function doc(id: string, region: RegDocument["tags"] extends null ? never : never, type: string): RegDocument {
  return {
    id,
    fileName: `${id}.pdf`,
    status: "approved",
    tags: { region: region as never, type: type as never },
    approver: null,
    createdAt: 0,
    approvedAt: 0,
    extractionSummary: { titleCount: 0, tableCount: 0, imageCount: 0, suspectRegionCount: 0 },
    sections: [],
  };
}

describe("buildArchiveTree", () => {
  it("always surfaces all three top-level types, even with no documents", () => {
    const tree = buildArchiveTree([]);
    expect(tree.map((t) => t.label)).toEqual(["글로벌 법", "글로벌 인증", "글로벌 표준"]);
    expect(tree.every((t) => t.regions.length === 0)).toBe(true);
  });

  it("groups documents under their type, then region, omitting empty region groups", () => {
    const documents = [doc("a", "eu", "standard"), doc("b", "us", "standard"), doc("c", "eu", "law")];
    const tree = buildArchiveTree(documents);

    const standard = tree.find((t) => t.type === "standard");
    expect(standard?.regions.map((r) => r.label)).toEqual(["미국", "유럽(EU)"]);
    expect(standard?.regions.find((r) => r.region === "eu")?.documents.map((d) => d.id)).toEqual(["a"]);

    const law = tree.find((t) => t.type === "law");
    expect(law?.regions.map((r) => r.label)).toEqual(["유럽(EU)"]);

    const cert = tree.find((t) => t.type === "cert");
    expect(cert?.regions).toEqual([]);
  });
});
