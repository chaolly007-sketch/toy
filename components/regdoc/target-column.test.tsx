import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TargetColumn } from "@/components/regdoc/target-column";
import type { RegDocument } from "@/types/regdoc";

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
  it("shows the translated body at the same position as the heading, and a draft status label", () => {
    render(<TargetColumn document={buildDocument()} />);

    expect(screen.getByTestId("document-status")).toHaveTextContent("초벌(미승인)");
    expect(screen.getByRole("link", { name: "4 Cyber security provisions" })).toBeInTheDocument();
    expect(screen.getByText("이 조항은 기본 규정을 정의합니다.")).toBeInTheDocument();
  });

  it("does not render translation text for a block section", () => {
    const doc = buildDocument({
      sections: [
        { id: "sec-0", order: 0, kind: "block", blockKind: "image", enHeading: null, blockImage: "", suspect: true },
      ],
    });
    render(<TargetColumn document={doc} />);

    expect(screen.getByRole("note")).toHaveTextContent("이미지");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
