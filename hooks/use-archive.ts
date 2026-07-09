import { useWorkingDocument } from "@/hooks/use-working-document";
import type { RegDocument } from "@/types/regdoc";

export function useArchive(): RegDocument[] {
  return useWorkingDocument().archivedDocuments;
}
