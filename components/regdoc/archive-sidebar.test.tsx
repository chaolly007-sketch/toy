import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ArchiveSidebar } from "@/components/regdoc/archive-sidebar";
import type { RegDocument } from "@/types/regdoc";

function doc(id: string, fileName: string, region: string, type: string): RegDocument {
  return {
    id,
    fileName,
    status: "approved",
    tags: { region: region as never, type: type as never },
    approver: null,
    createdAt: 0,
    approvedAt: 0,
    extractionSummary: { titleCount: 0, tableCount: 0, imageCount: 0, suspectRegionCount: 0 },
    sections: [],
  };
}

describe("ArchiveSidebar", () => {
  it("always shows the three top-level types", () => {
    render(<ArchiveSidebar documents={[]} />);
    expect(screen.getByRole("button", { name: "글로벌 법" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "글로벌 인증" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "글로벌 표준" })).toBeInTheDocument();
  });

  it("reveals region groups under a type once expanded", async () => {
    const user = userEvent.setup();
    const documents = [doc("a", "ETSI EN 303 645.pdf", "eu", "standard")];
    render(<ArchiveSidebar documents={documents} />);

    expect(screen.queryByRole("button", { name: /유럽\(EU\)/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "글로벌 표준" }));
    expect(screen.getByRole("button", { name: /유럽\(EU\)/ })).toBeInTheDocument();
  });

  it("reveals the document list under a region once expanded, and selecting one calls onSelect", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const documents = [doc("doc-42", "ETSI EN 303 645.pdf", "eu", "standard")];
    render(<ArchiveSidebar documents={documents} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: "글로벌 표준" }));
    await user.click(screen.getByRole("button", { name: /유럽\(EU\)/ }));

    const item = screen.getByText(/ETSI EN 303 645\.pdf/);
    await user.click(item);
    expect(onSelect).toHaveBeenCalledWith("doc-42");
  });
});
