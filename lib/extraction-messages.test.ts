import { describe, expect, it } from "vitest";
import { extractionErrorMessage } from "@/lib/extraction-messages";

describe("extractionErrorMessage", () => {
  it("maps not-a-pdf to the PDF-only guidance", () => {
    expect(extractionErrorMessage("not-a-pdf")).toBe("PDF 파일만 업로드할 수 있습니다.");
  });

  it("maps no-text to the scanned-PDF guidance", () => {
    expect(extractionErrorMessage("no-text")).toBe(
      "이 PDF에서 텍스트를 추출할 수 없습니다 (스캔본일 수 있음)."
    );
  });
});
