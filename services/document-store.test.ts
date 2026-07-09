import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import {
  clearWorkingDocument,
  listApprovedDocuments,
  loadWorkingDocument,
  saveApprovedDocument,
  saveWorkingDocument,
} from "@/services/document-store";
import type { RegDocument } from "@/types/regdoc";

function buildDocument(id: string, fileName: string): RegDocument {
  return {
    id,
    fileName,
    status: "draft",
    tags: null,
    approver: null,
    createdAt: 0,
    approvedAt: null,
    extractionSummary: { titleCount: 0, tableCount: 0, imageCount: 0, suspectRegionCount: 0 },
    sections: [],
  };
}

beforeEach(() => {
  // fresh IndexedDB per test so state doesn't leak across cases
  globalThis.indexedDB = new IDBFactory();
});

describe("document-store (working document)", () => {
  it("returns null when nothing has been saved yet", async () => {
    expect(await loadWorkingDocument()).toBeNull();
  });

  it("round-trips a saved working document", async () => {
    const doc = buildDocument("doc-1", "sample.pdf");
    await saveWorkingDocument(doc);
    expect(await loadWorkingDocument()).toEqual(doc);
  });

  it("clears the working document", async () => {
    await saveWorkingDocument(buildDocument("doc-1", "sample.pdf"));
    await clearWorkingDocument();
    expect(await loadWorkingDocument()).toBeNull();
  });
});

describe("document-store (archive)", () => {
  it("lists saved approved documents", async () => {
    await saveApprovedDocument(buildDocument("doc-a", "a.pdf"));
    await saveApprovedDocument(buildDocument("doc-b", "b.pdf"));
    const all = await listApprovedDocuments();
    expect(all.map((d) => d.id).sort()).toEqual(["doc-a", "doc-b"]);
  });
});
