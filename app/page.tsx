"use client";

import { useState } from "react";
import { BadgeCheck, Trash2 } from "lucide-react";
import { WorkingDocumentProvider } from "@/components/regdoc/working-document-provider";
import { useWorkingDocument } from "@/hooks/use-working-document";
import { UploadDropzone } from "@/components/regdoc/upload-dropzone";
import { SourceColumn } from "@/components/regdoc/source-column";
import { TargetColumn } from "@/components/regdoc/target-column";
import { ExtractionSummaryBar } from "@/components/regdoc/extraction-summary";
import { ApproveDialog } from "@/components/regdoc/approve-dialog";
import { ArchiveList } from "@/components/regdoc/archive-list";
import { ArchiveSidebar } from "@/components/regdoc/archive-sidebar";
import { Button } from "@/components/ui/button";
import { countUntranslated } from "@/lib/translation-status";

function RegDocScreen() {
  const {
    document,
    archivedDocuments,
    retrySection,
    setSectionKorean,
    approveDocument,
    resetWorkingDocument,
  } = useWorkingDocument();
  const [approveOpen, setApproveOpen] = useState(false);

  if (!document) {
    return (
      <main className="mx-auto flex max-w-6xl gap-6 p-6">
        <ArchiveSidebar documents={archivedDocuments} />
        <div className="flex-1 space-y-8">
          <UploadDropzone />
          <ArchiveList documents={archivedDocuments} />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-4 p-6">
      <div className="flex items-center justify-between gap-2">
        <ExtractionSummaryBar summary={document.extractionSummary} />
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => void resetWorkingDocument()}>
            <Trash2 data-icon="inline-start" />
            지우기
          </Button>
          <Button onClick={() => setApproveOpen(true)}>
            <BadgeCheck data-icon="inline-start" />
            승인…
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SourceColumn document={document} />
        <TargetColumn
          document={document}
          onRetry={retrySection}
          onManualSave={setSectionKorean}
          onEdit={setSectionKorean}
        />
      </div>
      <ApproveDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        untranslatedCount={countUntranslated(document.sections)}
        onApprove={async (tags) => {
          await approveDocument(tags);
          setApproveOpen(false);
        }}
      />
    </main>
  );
}

export default function Page() {
  return (
    <WorkingDocumentProvider>
      <RegDocScreen />
    </WorkingDocumentProvider>
  );
}
