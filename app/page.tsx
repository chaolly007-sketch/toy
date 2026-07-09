"use client";

import { WorkingDocumentProvider } from "@/components/regdoc/working-document-provider";
import { useWorkingDocument } from "@/hooks/use-working-document";
import { UploadDropzone } from "@/components/regdoc/upload-dropzone";
import { SourceColumn } from "@/components/regdoc/source-column";

function RegDocScreen() {
  const { document } = useWorkingDocument();

  if (!document) {
    return (
      <main className="mx-auto max-w-6xl p-6">
        <UploadDropzone />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl p-6">
      <SourceColumn document={document} />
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
