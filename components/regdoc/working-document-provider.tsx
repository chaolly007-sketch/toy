"use client";

import { useEffect, useMemo, useState } from "react";
import { WorkingDocumentContext, type WorkingDocumentState } from "@/hooks/use-working-document";
import { extractPdf } from "@/services/pdf-extractor";
import { translateOne, translateSections } from "@/services/translator";
import {
  clearWorkingDocument,
  deleteApprovedDocument,
  listApprovedDocuments,
  loadWorkingDocument,
  saveApprovedDocument,
  saveWorkingDocument,
} from "@/services/document-store";
import type { DocumentTags, ExtractionErrorReason, RegDocument, Section } from "@/types/regdoc";

export function WorkingDocumentProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WorkingDocumentState["status"]>("idle");
  const [document, setDocument] = useState<RegDocument | null>(null);
  const [error, setError] = useState<ExtractionErrorReason | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [archivedDocuments, setArchivedDocuments] = useState<RegDocument[]>([]);

  const refreshArchive = async () => {
    setArchivedDocuments(await listApprovedDocuments());
  };

  useEffect(() => {
    let cancelled = false;
    void Promise.all([loadWorkingDocument(), listApprovedDocuments()]).then(([loaded, archived]) => {
      if (cancelled) return;
      if (loaded) setDocument(loaded);
      setArchivedDocuments(archived);
      setHasHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasHydrated || !document) return;
    void saveWorkingDocument(document);
  }, [document, hasHydrated]);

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

  const replaceSection = (documentId: string, updated: Section) => {
    setDocument((current) => {
      if (!current || current.id !== documentId) return current;
      return {
        ...current,
        sections: current.sections.map((s) => (s.id === updated.id ? updated : s)),
      };
    });
  };

  const retrySection = async (sectionId: string) => {
    if (!document) return;
    const target = document.sections.find((s) => s.id === sectionId);
    if (!target || target.kind !== "text") return;

    const retried = await translateOne({ ...target, koStatus: "pending" });
    replaceSection(document.id, retried);
  };

  const setSectionKorean = (sectionId: string, text: string) => {
    if (!document) return;
    const target = document.sections.find((s) => s.id === sectionId);
    if (!target || target.kind !== "text") return;

    const nextStatus = target.koStatus === "failed" ? "manual" : target.koStatus === "pending" ? "ok" : target.koStatus;
    replaceSection(document.id, { ...target, koBody: text, koStatus: nextStatus });
  };

  const approveDocument = async (tags: DocumentTags) => {
    if (!document) return { ok: false as const };
    const approved: RegDocument = {
      ...document,
      status: "approved",
      tags,
      approvedAt: Date.now(),
    };
    try {
      // Durable in the new location before removing from the old one — if
      // clearWorkingDocument throws, the document still exists (as a draft),
      // never silently vanishing from both places.
      await saveApprovedDocument(approved);
      await clearWorkingDocument();
    } catch (err) {
      console.error("approveDocument failed", err);
      return { ok: false as const };
    }
    setDocument(null);
    await refreshArchive();
    return { ok: true as const };
  };

  const resetWorkingDocument = async () => {
    await clearWorkingDocument();
    setDocument(null);
    setError(null);
  };

  const unapproveDocument = async (documentId: string) => {
    if (document) {
      return { ok: false as const, reason: "slot-occupied" as const };
    }
    const target = archivedDocuments.find((d) => d.id === documentId);
    if (!target) return { ok: false as const };

    const reverted: RegDocument = { ...target, status: "draft", approvedAt: null };
    try {
      // Durable in the working slot before removing from the archive — if
      // deleteApprovedDocument throws, the document still exists in the
      // archive rather than being lost from both places.
      await saveWorkingDocument(reverted);
      await deleteApprovedDocument(documentId);
    } catch (err) {
      console.error("unapproveDocument failed", err);
      return { ok: false as const };
    }
    setDocument(reverted);
    await refreshArchive();
    return { ok: true as const };
  };

  const value = useMemo<WorkingDocumentState>(
    () => ({
      status,
      document,
      error,
      hasHydrated,
      archivedDocuments,
      uploadFile,
      retrySection,
      setSectionKorean,
      approveDocument,
      resetWorkingDocument,
      unapproveDocument,
    }),
    [status, document, error, hasHydrated, archivedDocuments]
  );

  return <WorkingDocumentContext value={value}>{children}</WorkingDocumentContext>;
}
