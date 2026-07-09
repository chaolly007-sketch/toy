"use client";

import { useMemo, useState } from "react";
import { WorkingDocumentContext, type WorkingDocumentState } from "@/hooks/use-working-document";
import { extractPdf } from "@/services/pdf-extractor";
import { translateSections } from "@/services/translator";
import type { ExtractionErrorReason, RegDocument } from "@/types/regdoc";

export function WorkingDocumentProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WorkingDocumentState["status"]>("idle");
  const [document, setDocument] = useState<RegDocument | null>(null);
  const [error, setError] = useState<ExtractionErrorReason | null>(null);

  const uploadFile = async (file: File) => {
    setStatus("extracting");
    setError(null);
    const result = await extractPdf(file);

    if (!result.ok) {
      setError(result.error.reason);
      setStatus("error");
      return;
    }

    const newDocument: RegDocument = {
      id: crypto.randomUUID(),
      fileName: result.document.fileName,
      status: "draft",
      sections: result.document.sections,
      tags: null,
      approver: null,
      extractionSummary: result.document.extractionSummary,
      createdAt: Date.now(),
      approvedAt: null,
    };
    setDocument(newDocument);
    setStatus("idle");

    const translatedSections = await translateSections(newDocument.sections);
    setDocument((current) =>
      current && current.id === newDocument.id ? { ...current, sections: translatedSections } : current
    );
  };

  const value = useMemo<WorkingDocumentState>(
    () => ({ status, document, error, uploadFile }),
    [status, document, error]
  );

  return <WorkingDocumentContext value={value}>{children}</WorkingDocumentContext>;
}
