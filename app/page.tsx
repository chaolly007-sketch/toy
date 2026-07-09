"use client";

import { WorkingDocumentProvider } from "@/components/regdoc/working-document-provider";
import { useWorkingDocument } from "@/hooks/use-working-document";
import { UploadDropzone } from "@/components/regdoc/upload-dropzone";
import { SourceColumn } from "@/components/regdoc/source-column";
import { TargetColumn } from "@/components/regdoc/target-column";
import { ExtractionSummaryBar } from "@/components/regdoc/extraction-summary";

function RegDocScreen() {
  const { document, retrySection, setSectionKorean } = useWorkingDocument();

  if (!document) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <UploadDropzone />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-4 p-6">
      <ExtractionSummaryBar summary={document.extractionSummary} />
      <div className="grid grid-cols-2 gap-4">
        <SourceColumn document={document} />
        <TargetColumn
          document={document}
          onRetry={retrySection}
          onManualSave={setSectionKorean}
          onEdit={setSectionKorean}
        />
      </div>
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
