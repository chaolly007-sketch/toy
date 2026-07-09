"use client";

import { useState } from "react";
import { AlertTriangle, RotateCw, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BlockSectionView } from "@/components/regdoc/block-section-view";
import type { RegDocument } from "@/types/regdoc";

function FailedSection({
  sectionId,
  onRetry,
  onManualSave,
}: {
  sectionId: string;
  onRetry?: (sectionId: string) => void;
  onManualSave?: (sectionId: string, text: string) => void;
}) {
  const [draft, setDraft] = useState("");

  return (
    <div className="space-y-2">
      <p role="alert" className="flex items-center gap-2 text-xs text-destructive">
        <AlertTriangle className="size-3" />
        번역 실패 — 재시도
        <Button variant="outline" size="sm" onClick={() => onRetry?.(sectionId)}>
          <RotateCw data-icon="inline-start" />
          재시도
        </Button>
      </p>
      <Textarea
        placeholder="국문을 직접 입력하세요"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={draft.trim().length === 0}
        onClick={() => onManualSave?.(sectionId, draft)}
      >
        <Pencil data-icon="inline-start" />
        직접 입력 적용
      </Button>
    </div>
  );
}

export function TargetColumn({
  document,
  onRetry,
  onManualSave,
  onEdit,
}: {
  document: RegDocument;
  onRetry?: (sectionId: string) => void;
  onManualSave?: (sectionId: string, text: string) => void;
  onEdit?: (sectionId: string, text: string) => void;
}) {
  let previousPage: number | null = null;

  return (
    <div data-testid="target-column">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-xs" data-testid="document-status">
          {document.status === "approved" ? "승인됨" : "초벌(미승인)"}
        </span>
      </div>
      <div>
        {document.sections.map((section) => {
          const showPageDivider = previousPage !== null && section.page !== previousPage;
          previousPage = section.page;

          return (
            <div key={section.id} id={`ko-${section.id}`}>
              {showPageDivider && (
                <p className="mt-4 mb-2 border-t pt-2 text-xs text-muted-foreground" data-testid="page-divider">
                  — {section.page} 페이지 —
                </p>
              )}
              {section.kind === "text" ? (
                <>
                  {section.enHeading && <h3>{section.enHeading}</h3>}
                  {section.koStatus === "failed" ? (
                    <FailedSection sectionId={section.id} onRetry={onRetry} onManualSave={onManualSave} />
                  ) : (
                    <Textarea
                      aria-label={section.enHeading ?? "국문 본문"}
                      value={section.koBody}
                      onChange={(e) => onEdit?.(section.id, e.target.value)}
                    />
                  )}
                </>
              ) : (
                <BlockSectionView section={section} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
