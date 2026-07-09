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
import { ApprovedView } from "@/components/regdoc/approved-view";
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
    unapproveDocument,
  } = useWorkingDocument();
  const [approveOpen, setApproveOpen] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const viewingDoc = viewingId ? archivedDocuments.find((d) => d.id === viewingId) ?? null : null;

  let content: React.ReactNode;

  if (viewingDoc) {
    content = (
      <ApprovedView
        document={viewingDoc}
        onBack={() => setViewingId(null)}
        onUnapprove={async (id) => {
          const result = await unapproveDocument(id);
          if (result.ok) setViewingId(null);
          return result;
        }}
      />
    );
  } else if (document) {
    content = (
      <>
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
          initialTags={document.tags}
          onApprove={async (tags, confirmedIncomplete) => {
            const result = await approveDocument(tags, confirmedIncomplete);
            if (result.ok) setApproveOpen(false);
          }}
        />
      </>
    );
  } else {
    content = (
      <div className="flex-1 space-y-8">
        <UploadDropzone />
        <ArchiveList documents={archivedDocuments} onView={setViewingId} />
      </div>
    );
  }

  return (
    <main className="mx-auto flex max-w-7xl gap-6 p-6">
      <ArchiveSidebar documents={archivedDocuments} onSelect={setViewingId} />
      <div className="flex-1 space-y-4">{content}</div>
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
