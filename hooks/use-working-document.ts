"use client";

import { createContext, useContext } from "react";
import type { DocumentTags, ExtractionErrorReason, RegDocument } from "@/types/regdoc";

export type WorkingDocumentStatus = "idle" | "extracting" | "error";

export interface WorkingDocumentState {
  status: WorkingDocumentStatus;
  document: RegDocument | null;
  error: ExtractionErrorReason | null;
  hasHydrated: boolean;
  archivedDocuments: RegDocument[];
  uploadFile: (file: File) => Promise<void>;
  retrySection: (sectionId: string) => Promise<void>;
  setSectionKorean: (sectionId: string, text: string) => void;
  approveDocument: (
    tags: DocumentTags,
    confirmedIncomplete?: boolean
  ) => Promise<{ ok: boolean; reason?: "untranslated" }>;
  resetWorkingDocument: () => Promise<void>;
  unapproveDocument: (documentId: string) => Promise<{ ok: boolean; reason?: "slot-occupied" }>;
}

export const WorkingDocumentContext = createContext<WorkingDocumentState | null>(null);

export function useWorkingDocument(): WorkingDocumentState {
  const ctx = useContext(WorkingDocumentContext);
  if (!ctx) {
    throw new Error("useWorkingDocument must be used within WorkingDocumentProvider");
  }
  return ctx;
}
