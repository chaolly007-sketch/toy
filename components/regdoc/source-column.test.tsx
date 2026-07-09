import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { SourceColumn } from "@/components/regdoc/source-column";
import type { RegDocument } from "@/types/regdoc";

function buildDocument(): RegDocument {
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
        koBody: "",
        koStatus: "pending",
      },
    ],
  };
}

describe("SourceColumn", () => {
  it("renders the heading as a TOC entry and the body text", () => {
    render(<SourceColumn document={buildDocument()} />);

    expect(screen.getByRole("link", { name: "4 Cyber security provisions" })).toBeInTheDocument();
    expect(screen.getByText("This clause defines baseline provisions.")).toBeInTheDocument();
  });

  it("shows a '제목 없음' TOC state and still renders the body when no heading was detected", () => {
    const doc = buildDocument();
    doc.sections = [
      { id: "sec-0", order: 0, kind: "text", enHeading: null, enBody: "Plain memo text.", koBody: "", koStatus: "pending" },
    ];
    render(<SourceColumn document={doc} />);

    expect(screen.getByText("제목 없음")).toBeInTheDocument();
    expect(screen.getByText("Plain memo text.")).toBeInTheDocument();
  });
});
