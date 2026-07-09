import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { extractPdf } from "@/services/pdf-extractor";
import { deriveToc } from "@/lib/toc";

const FIXTURE_PATH = path.resolve(
  __dirname,
  "../artifacts/regdoc/evidence/fixtures/sample-standard.pdf"
);

const EXPECTED_TOC = [
  "1 Scope",
  "2 References",
  "4 Cyber security provisions for consumer IoT",
  "4.1 No universal default passwords",
  "4.2 Implement a means to manage reports of vulnerabilities",
  "5 Reporting implementation",
];

function loadFixture(name = "sample-standard.pdf") {
  const bytes = readFileSync(FIXTURE_PATH.replace("sample-standard.pdf", name));
  return new File([bytes], name, { type: "application/pdf" });
}

describe("extractPdf", () => {
  it("extracts numbered headings as TOC entries, excluding un-numbered paragraphs", async () => {
    const file = loadFixture();
    const result = await extractPdf(file);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const toc = deriveToc(result.document.sections);
    expect(toc.map((t) => t.heading)).toEqual(EXPECTED_TOC);

    const bodyOnlySection = result.document.sections.find((s) =>
      s.kind === "text" && s.enBody.includes("This document specifies provisions")
    );
    expect(bodyOnlySection).toBeTruthy();
  });

  it("rejects a non-PDF file", async () => {
    const file = new File(["hello"], "notes.txt", { type: "text/plain" });
    const result = await extractPdf(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.reason).toBe("not-a-pdf");
  });

  it("rejects a PDF with no extractable text", async () => {
    const file = loadFixture("blank-page.pdf");
    const result = await extractPdf(file);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.reason).toBe("no-text");
  });

  it("captures table and image regions as non-translatable blocks, counted in the summary", async () => {
    const file = loadFixture("with-blocks.pdf");
    const result = await extractPdf(file);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const blocks = result.document.sections.filter((s) => s.kind === "block");
    expect(blocks.map((b) => (b.kind === "block" ? b.blockKind : null))).toEqual(["image", "table"]);
    for (const block of blocks) {
      if (block.kind !== "block") continue;
      expect(block.enHeading).toBeNull();
    }

    expect(result.document.extractionSummary).toMatchObject({
      titleCount: 3,
      imageCount: 1,
      tableCount: 1,
    });
  });

  it("treats a PDF with no numbered headings as a single section (not rejected)", async () => {
    const file = loadFixture("no-headings.pdf");
    const result = await extractPdf(file);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const toc = deriveToc(result.document.sections);
    expect(toc).toEqual([]);
    expect(result.document.sections).toHaveLength(1);
    expect(result.document.sections[0].enHeading).toBeNull();
  });
});
