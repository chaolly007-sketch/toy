import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ExtractionSummaryBar } from "@/components/regdoc/extraction-summary";

describe("ExtractionSummaryBar", () => {
  it("shows the detected title/table/image counts", () => {
    render(
      <ExtractionSummaryBar
        summary={{ titleCount: 12, tableCount: 3, imageCount: 2, suspectRegionCount: 0 }}
      />
    );
    expect(screen.getByText("제목 12")).toBeInTheDocument();
    expect(screen.getByText("표 3")).toBeInTheDocument();
    expect(screen.getByText("이미지 2")).toBeInTheDocument();
  });

  it("flags suspect regions needing manual comparison against the original", () => {
    render(
      <ExtractionSummaryBar
        summary={{ titleCount: 5, tableCount: 1, imageCount: 1, suspectRegionCount: 1 }}
      />
    );
    expect(screen.getByText(/캡처 실패 의심 1곳/)).toBeInTheDocument();
  });
});
