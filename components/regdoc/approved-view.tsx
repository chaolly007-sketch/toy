"use client";

import { useState } from "react";
import { ArrowLeft, BadgeCheck, Lock, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BlockSectionView } from "@/components/regdoc/block-section-view";
import { regionLabel, docTypeLabel } from "@/config/taxonomy";
import type { RegDocument } from "@/types/regdoc";

export function ApprovedView({
  document,
  onBack,
  onUnapprove,
}: {
  document: RegDocument;
  onBack: () => void;
  onUnapprove: (documentId: string) => Promise<{ ok: boolean; reason?: "slot-occupied" }>;
}) {
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);
  let previousPage: number | null = null;

  const handleUnapprove = async () => {
    const result = await onUnapprove(document.id);
    if (!result.ok && result.reason === "slot-occupied") {
      setBlockedMessage("진행 중 문서를 먼저 지우거나 승인하세요.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex-1 truncate text-sm font-medium">{document.fileName}</span>
        <Badge>
          <BadgeCheck data-icon="inline-start" className="size-3" />
          승인됨
        </Badge>
        {document.tags && (
          <>
            <Badge variant="secondary">{regionLabel(document.tags.region)}</Badge>
            <Badge variant="secondary">{docTypeLabel(document.tags.type)}</Badge>
          </>
        )}
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft data-icon="inline-start" />
          아카이브
        </Button>
        <Button variant="outline" size="sm" onClick={() => void handleUnapprove()}>
          <Undo2 data-icon="inline-start" />
          승인 취소
        </Button>
      </div>

      {blockedMessage && (
        <p role="alert" className="text-xs text-destructive">
          {blockedMessage}
        </p>
      )}

      <div className="flex items-center gap-2 rounded-lg border p-2 text-xs text-muted-foreground">
        <Lock className="size-3" />
        승인본은 읽기전용입니다. 수정하려면 &quot;승인 취소&quot; 후 재편집하세요.
      </div>

      <div>
        {document.sections.map((section) => {
          const showPageDivider = previousPage !== null && section.page !== previousPage;
          previousPage = section.page;

          return (
            <div key={section.id}>
              {showPageDivider && (
                <p className="mt-4 mb-2 border-t pt-2 text-xs text-muted-foreground" data-testid="page-divider">
                  — {section.page} 페이지 —
                </p>
              )}
              {section.kind === "text" ? (
                <div className="grid grid-cols-2 gap-4 border-b pb-2">
                  <div>
                    {section.enHeading && <h3 className="text-sm font-medium">{section.enHeading}</h3>}
                    <p className="text-sm">{section.enBody}</p>
                  </div>
                  <div>
                    {section.enHeading && <h3 className="text-sm font-medium">{section.enHeading}</h3>}
                    <p className="text-sm">{section.koBody}</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 border-b pb-2">
                  <BlockSectionView section={section} />
                  <BlockSectionView section={section} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
