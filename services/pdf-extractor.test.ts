import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { extractPdf } from "@/services/pdf-extractor";

const FIXTURE_DIR = path.resolve(__dirname, "../artifacts/regdoc/evidence/fixtures");

function loadFixture(name: string) {
  const bytes = readFileSync(path.join(FIXTURE_DIR, name));
  return new File([bytes], name, { type: "application/pdf" });
}

describe("extractPdf", () => {
  it("extracts numbered headings in order, excluding un-numbered paragraphs, tagged with their page", async () => {
    const result = await extractPdf(loadFixture("sample-standard.pdf"));

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const headings = result.document.sections.filter((s) => s.enHeading).map((s) => s.enHeading);
    expect(headings).toEqual([
      "1 Scope",
      "2 References",
      "4 Cyber security provisions for consumer IoT",
      "4.1 No universal default passwords",
      "4.2 Implement a means to manage reports of vulnerabilities",
      "5 Reporting implementation",
    ]);
    expect(result.document.sections.every((s) => s.page === 1)).toBe(true);

    const bodyOnlySection = result.document.sections.find(
      (s) => s.kind === "text" && s.enBody.includes("This document specifies provisions")
    );
    expect(bodyOnlySection).toBeTruthy();
  });

  it("rejects a non-PDF file", async () => {
    const result = await extractPdf(new File(["hello"], "notes.txt", { type: "text/plain" }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.reason).toBe("not-a-pdf");
  });

  it("rejects a PDF with no extractable text", async () => {
    const result = await extractPdf(loadFixture("blank-page.pdf"));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.reason).toBe("no-text");
  });

  it("captures a table as HTML rows, not an image, and never sets enHeading on a block", async () => {
    const result = await extractPdf(loadFixture("with-blocks.pdf"));

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const blocks = result.document.sections.filter((s) => s.kind === "block");
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ blockKind: "table", enHeading: null });
    expect(blocks[0]).toHaveProperty("tableRows");
    expect(blocks[0]).not.toHaveProperty("blockImage");
  });

  it("captures an image only when a nearby line reads like a Figure caption", async () => {
    const withCaption = await extractPdf(loadFixture("figure-image.pdf"));
    expect(withCaption.ok).toBe(true);
    if (!withCaption.ok) return;
    expect(withCaption.document.extractionSummary.imageCount).toBe(1);

    // with-blocks.pdf's image sits under prose that mentions "figure" but never as a
    // numbered caption ("Figure 1") — it must NOT be captured.
    const withoutCaption = await extractPdf(loadFixture("with-blocks.pdf"));
    expect(withoutCaption.ok).toBe(true);
    if (!withoutCaption.ok) return;
    expect(withoutCaption.document.extractionSummary.imageCount).toBe(0);
  });

  it("strips a line that repeats verbatim across 3+ pages as running header/footer boilerplate", async () => {
    const result = await extractPdf(loadFixture("repeated-header.pdf"));

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const allText = result.document.sections
      .filter((s) => s.kind === "text")
      .map((s) => `${s.enHeading ?? ""} ${s.enBody}`)
      .join(" ");
    expect(allText).not.toContain("SAMPLE STD 000 111");

    expect(result.document.sections.map((s) => s.page)).toEqual([1, 2, 3]);
    expect(
      result.document.sections.filter((s) => s.kind === "text").map((s) => s.enBody)
    ).toEqual([
      "This is the body text unique to page 1.",
      "This is the body text unique to page 2.",
      "This is the body text unique to page 3.",
    ]);
  });

  it("does not treat a short document's own content as boilerplate", async () => {
    // sample-standard.pdf is a single page; nothing in it should get stripped by the
    // repeated-line heuristic, which only kicks in at 3+ pages.
    const result = await extractPdf(loadFixture("sample-standard.pdf"));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.sections.length).toBeGreaterThan(0);
  });

  it("treats a PDF with no numbered headings as a single section (not rejected)", async () => {
    const result = await extractPdf(loadFixture("no-headings.pdf"));

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.document.sections).toHaveLength(1);
    expect(result.document.sections[0].enHeading).toBeNull();
  });
});
