import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ArchiveList } from "@/components/regdoc/archive-list";
import type { RegDocument } from "@/types/regdoc";

function approvedDoc(overrides: Partial<RegDocument> = {}): RegDocument {
  return {
    id: "doc-1",
    fileName: "ETSI EN 303 645.pdf",
    status: "approved",
    tags: { region: "eu", type: "standard" },
    approver: null,
    createdAt: 0,
    approvedAt: 1,
    extractionSummary: { titleCount: 0, tableCount: 0, imageCount: 0, suspectRegionCount: 0 },
    sections: [],
    ...overrides,
  };
}

describe("ArchiveList", () => {
  it("shows an empty-state message when there are no approved documents", () => {
    render(<ArchiveList documents={[]} />);
    expect(screen.getByText("승인된 문서가 없습니다.")).toBeInTheDocument();
  });

  it("lists an approved document with its region/type tags", () => {
    render(<ArchiveList documents={[approvedDoc()]} />);
    expect(screen.getByText("ETSI EN 303 645.pdf")).toBeInTheDocument();
    expect(screen.getByText("유럽(EU)")).toBeInTheDocument();
    expect(screen.getByText("표준")).toBeInTheDocument();
    expect(screen.getByText("승인됨")).toBeInTheDocument();
  });

  it("calls onView with the document id when '보기' is clicked", async () => {
    const onView = vi.fn();
    render(<ArchiveList documents={[approvedDoc({ id: "doc-42" })]} onView={onView} />);

    await userEvent.click(screen.getByRole("button", { name: "보기" }));
    expect(onView).toHaveBeenCalledWith("doc-42");
  });
});
