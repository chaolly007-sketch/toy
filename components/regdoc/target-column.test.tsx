import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TargetColumn } from "@/components/regdoc/target-column";
import type { RegDocument, Section } from "@/types/regdoc";

function buildDocument(overrides: Partial<RegDocument> = {}): RegDocument {
  return {
    id: "doc-1",
    fileName: "sample.pdf",
    status: "draft",
    tags: null,
    approver: null,
    createdAt: 0,
    approvedAt: null,
    extractionSummary: { titleCount: 1, tableCount: 0, imageCount: 0, suspectRegionCount: 0 },
    sections: [
      {
        id: "sec-0",
        order: 0,
        page: 1,
        kind: "text",
        enHeading: "4 Cyber security provisions",
        enBody: "This clause defines baseline provisions.",
        koBody: "이 조항은 기본 규정을 정의합니다.",
        koStatus: "ok",
      },
    ],
    ...overrides,
  };
}

describe("TargetColumn", () => {
  it("shows the translated body at the same position as the heading, and a draft status label, with no TOC", () => {
    render(<TargetColumn document={buildDocument()} />);

    expect(screen.getByTestId("document-status")).toHaveTextContent("초벌(미승인)");
    expect(screen.getByRole("heading", { name: "4 Cyber security provisions" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "4 Cyber security provisions" })).toHaveValue(
      "이 조항은 기본 규정을 정의합니다."
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("lets the operator edit an already-translated section inline and reflects the change immediately", () => {
    const onEdit = vi.fn();
    render(<TargetColumn document={buildDocument()} onEdit={onEdit} />);

    const box = screen.getByRole("textbox", { name: "4 Cyber security provisions" });
    fireEvent.change(box, { target: { value: "AAA" } });

    expect(onEdit).toHaveBeenCalledWith("sec-0", "AAA");
  });

  it("does not render translation text for an image block", () => {
    const doc = buildDocument({
      sections: [
        { id: "sec-0", order: 0, page: 1, kind: "block", blockKind: "image", enHeading: null, blockImage: "", suspect: true },
      ],
    });
    render(<TargetColumn document={doc} />);

    expect(screen.getByRole("note")).toHaveTextContent("이미지");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders a table block as an HTML table, identical to the source side's data", () => {
    const doc = buildDocument({
      sections: [
        {
          id: "sec-0",
          order: 0,
          page: 1,
          kind: "block",
          blockKind: "table",
          enHeading: null,
          tableRows: [["A", "B"]],
        },
      ],
    });
    render(<TargetColumn document={doc} />);
    expect(screen.getByTestId("table-block").tagName).toBe("TABLE");
  });

  it("shows a page divider between sections on different pages", () => {
    const doc = buildDocument({
      sections: [
        { id: "sec-0", order: 0, page: 1, kind: "text", enHeading: null, enBody: "", koBody: "Page one.", koStatus: "ok" },
        { id: "sec-1", order: 1, page: 2, kind: "text", enHeading: null, enBody: "", koBody: "Page two.", koStatus: "ok" },
      ],
    });
    render(<TargetColumn document={doc} />);
    expect(screen.getByTestId("page-divider")).toHaveTextContent("2");
  });

  it("shows a retry affordance for a failed section and calls onRetry with its id", async () => {
    const failedSection: Section = {
      id: "sec-fail",
      order: 0,
      page: 1,
      kind: "text",
      enHeading: "4.2 Vulnerability disclosure",
      enBody: "The manufacturer shall publish a policy.",
      koBody: "",
      koStatus: "failed",
    };
    const onRetry = vi.fn();
    render(<TargetColumn document={buildDocument({ sections: [failedSection] })} onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("번역 실패");
    await userEvent.click(screen.getByRole("button", { name: /재시도/ }));
    expect(onRetry).toHaveBeenCalledWith("sec-fail");
  });

  it("lets the operator type a manual translation for a failed section and apply it", async () => {
    const failedSection: Section = {
      id: "sec-fail",
      order: 0,
      page: 1,
      kind: "text",
      enHeading: null,
      enBody: "The manufacturer shall publish a policy.",
      koBody: "",
      koStatus: "failed",
    };
    const onManualSave = vi.fn();
    render(
      <TargetColumn document={buildDocument({ sections: [failedSection] })} onManualSave={onManualSave} />
    );

    await userEvent.type(screen.getByPlaceholderText("국문을 직접 입력하세요"), "제조사는 정책을 공개해야 합니다.");
    await userEvent.click(screen.getByRole("button", { name: /직접 입력 적용/ }));

    expect(onManualSave).toHaveBeenCalledWith("sec-fail", "제조사는 정책을 공개해야 합니다.");
  });
});
