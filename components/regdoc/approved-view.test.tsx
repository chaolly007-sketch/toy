import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApprovedView } from "@/components/regdoc/approved-view";
import type { RegDocument } from "@/types/regdoc";

function approvedDoc(): RegDocument {
  return {
    id: "doc-1",
    fileName: "ETSI EN 303 645.pdf",
    status: "approved",
    tags: { region: "eu", type: "standard" },
    approver: null,
    createdAt: 0,
    approvedAt: 1,
    extractionSummary: { titleCount: 0, tableCount: 0, imageCount: 0, suspectRegionCount: 0 },
    sections: [
      {
        id: "sec-0",
        order: 0,
        page: 1,
        kind: "text",
        enHeading: "4 Provisions",
        enBody: "EN body",
        koBody: "KO body",
        koStatus: "ok",
      },
    ],
  };
}

describe("ApprovedView", () => {
  it("shows the document's tags and approved status, read-only content", () => {
    render(<ApprovedView document={approvedDoc()} onBack={() => {}} onUnapprove={async () => ({ ok: true })} />);
    expect(screen.getByText("승인됨")).toBeInTheDocument();
    expect(screen.getByText("유럽(EU)")).toBeInTheDocument();
    expect(screen.getByText("표준")).toBeInTheDocument();
    expect(screen.getByText("EN body")).toBeInTheDocument();
    expect(screen.getByText("KO body")).toBeInTheDocument();
  });

  it("calls onUnapprove and shows nothing extra when the unapprove succeeds", async () => {
    const user = userEvent.setup();
    const onUnapprove = vi.fn().mockResolvedValue({ ok: true });
    render(<ApprovedView document={approvedDoc()} onBack={() => {}} onUnapprove={onUnapprove} />);

    await user.click(screen.getByRole("button", { name: /승인 취소/ }));
    expect(onUnapprove).toHaveBeenCalledWith("doc-1");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the slot-occupied block message when unapprove is rejected", async () => {
    const user = userEvent.setup();
    const onUnapprove = vi.fn().mockResolvedValue({ ok: false, reason: "slot-occupied" });
    render(<ApprovedView document={approvedDoc()} onBack={() => {}} onUnapprove={onUnapprove} />);

    await user.click(screen.getByRole("button", { name: /승인 취소/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("진행 중 문서를 먼저 지우거나 승인하세요.");
  });

  it("calls onBack when '아카이브' is clicked", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<ApprovedView document={approvedDoc()} onBack={onBack} onUnapprove={async () => ({ ok: true })} />);

    await user.click(screen.getByRole("button", { name: /아카이브/ }));
    expect(onBack).toHaveBeenCalled();
  });
});
