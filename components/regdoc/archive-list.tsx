import { FileCheck2, Eye, Archive } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { regionLabel, docTypeLabel } from "@/config/taxonomy";
import type { RegDocument } from "@/types/regdoc";

export function ArchiveList({
  documents,
  onView,
}: {
  documents: RegDocument[];
  onView?: (documentId: string) => void;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
        <Archive className="size-4" />
        아카이브 (승인본)
      </div>
      {documents.length === 0 ? (
        <p className="text-xs text-muted-foreground">승인된 문서가 없습니다.</p>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center gap-3 rounded-lg border p-3">
              <FileCheck2 className="size-5 shrink-0 text-muted-foreground" />
              <span className="flex-1 truncate text-sm font-medium">{doc.fileName}</span>
              {doc.tags && (
                <>
                  <Badge variant="secondary">{regionLabel(doc.tags.region)}</Badge>
                  <Badge variant="secondary">{docTypeLabel(doc.tags.type)}</Badge>
                </>
              )}
              <Badge>승인됨</Badge>
              <Button variant="outline" size="sm" onClick={() => onView?.(doc.id)}>
                <Eye data-icon="inline-start" />
                보기
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
