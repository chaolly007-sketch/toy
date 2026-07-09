import { ListChecks, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ExtractionSummary } from "@/types/regdoc";

export function ExtractionSummaryBar({ summary }: { summary: ExtractionSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-xs">
      <span className="flex items-center gap-1 font-medium text-muted-foreground">
        <ListChecks className="size-3" />
        추출 요약
      </span>
      <Badge variant="secondary">제목 {summary.titleCount}</Badge>
      <Badge variant="secondary">표 {summary.tableCount}</Badge>
      <Badge variant="secondary">이미지 {summary.imageCount}</Badge>
      {summary.suspectRegionCount > 0 && (
        <span className="ml-auto flex items-center gap-1 text-destructive">
          <AlertTriangle className="size-3" />
          캡처 실패 의심 {summary.suspectRegionCount}곳 — 원본 대조 필요
        </span>
      )}
    </div>
  );
}
