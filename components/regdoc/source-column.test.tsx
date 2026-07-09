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
        page: 1,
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
  it("renders the heading and body text, with no TOC navigation", () => {
    render(<SourceColumn document={buildDocument()} />);

    expect(screen.getByRole("heading", { name: "4 Cyber security provisions" })).toBeInTheDocument();
    expect(screen.getByText("This clause defines baseline provisions.")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("renders an image block as a non-selectable placeholder when capture failed", () => {
    const doc = buildDocument();
    doc.sections = [
      {
        id: "sec-0",
        order: 0,
        page: 1,
        kind: "block",
        blockKind: "image",
        enHeading: null,
        blockImage: "",
        suspect: true,
      },
    ];
    render(<SourceColumn document={doc} />);

    const placeholder = screen.getByTestId("block-placeholder");
    expect(placeholder).toHaveTextContent("이미지");
    expect(placeholder).toHaveTextContent("캡처 실패 의심");
  });

  it("renders a table block as an HTML table", () => {
    const doc = buildDocument();
    doc.sections = [
      {
        id: "sec-0",
        order: 0,
        page: 1,
        kind: "block",
        blockKind: "table",
        enHeading: null,
        tableRows: [
          ["Name", "Status"],
          ["Alice", "OK"],
        ],
      },
    ];
    render(<SourceColumn document={doc} />);

    const table = screen.getByTestId("table-block");
    expect(table.tagName).toBe("TABLE");
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("OK")).toBeInTheDocument();
  });

  it("shows a page divider between sections on different pages", () => {
    const doc = buildDocument();
    doc.sections = [
      { id: "sec-0", order: 0, page: 1, kind: "text", enHeading: null, enBody: "Page one body.", koBody: "", koStatus: "pending" },
      { id: "sec-1", order: 1, page: 2, kind: "text", enHeading: null, enBody: "Page two body.", koBody: "", koStatus: "pending" },
    ];
    render(<SourceColumn document={doc} />);

    expect(screen.getByTestId("page-divider")).toHaveTextContent("2");
    expect(screen.getByText("Page one body.")).toBeInTheDocument();
    expect(screen.getByText("Page two body.")).toBeInTheDocument();
  });

  it("always shows the English source regardless of koStatus (불변 규칙 1)", () => {
    const koStatuses = ["pending", "ok", "failed", "manual"] as const;
    for (const koStatus of koStatuses) {
      const doc = buildDocument();
      doc.sections = [
        {
          id: "sec-0",
          order: 0,
          page: 1,
          kind: "text",
          enHeading: "4 Provisions",
          enBody: `EN body for ${koStatus}`,
          koBody: "",
          koStatus,
        },
      ];
      render(<SourceColumn document={doc} />);
      expect(screen.getByText(`EN body for ${koStatus}`)).toBeInTheDocument();
    }
  });

  it("renders body text with no heading when none was detected", () => {
    const doc = buildDocument();
    doc.sections = [
      { id: "sec-0", order: 0, page: 1, kind: "text", enHeading: null, enBody: "Plain memo text.", koBody: "", koStatus: "pending" },
    ];
    render(<SourceColumn document={doc} />);

    expect(screen.getByText("Plain memo text.")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
