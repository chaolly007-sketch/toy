import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkingDocumentContext, type WorkingDocumentState } from "@/hooks/use-working-document";
import { UploadDropzone } from "@/components/regdoc/upload-dropzone";

function renderWithState(overrides: Partial<WorkingDocumentState>) {
  const value: WorkingDocumentState = {
    status: "idle",
    document: null,
    error: null,
    hasHydrated: true,
    archivedDocuments: [],
    uploadFile: vi.fn(),
    retrySection: vi.fn(),
    setSectionKorean: vi.fn(),
    approveDocument: vi.fn(),
    resetWorkingDocument: vi.fn(),
    unapproveDocument: vi.fn(),
    ...overrides,
  };
  return render(
    <WorkingDocumentContext value={value}>
      <UploadDropzone />
    </WorkingDocumentContext>
  );
}

describe("UploadDropzone", () => {
  it("shows the PDF-only message and does not proceed when a non-PDF file was rejected", () => {
    renderWithState({ error: "not-a-pdf" });
    expect(screen.getByText("PDF 파일만 업로드할 수 있습니다.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /파일 선택/ })).toBeInTheDocument();
  });

  it("shows the scanned-PDF message when text extraction fails", () => {
    renderWithState({ error: "no-text" });
    expect(
      screen.getByText("이 PDF에서 텍스트를 추출할 수 없습니다 (스캔본일 수 있음).")
    ).toBeInTheDocument();
  });
});
