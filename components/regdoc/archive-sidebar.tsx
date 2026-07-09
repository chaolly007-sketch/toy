"use client";

import { ChevronRight, FolderTree, Globe } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { buildArchiveTree } from "@/lib/archive-tree";
import type { RegDocument } from "@/types/regdoc";

export function ArchiveSidebar({
  documents,
  onSelect,
}: {
  documents: RegDocument[];
  onSelect?: (documentId: string) => void;
}) {
  const tree = buildArchiveTree(documents);

  return (
    <aside className="w-56 shrink-0 space-y-1 rounded-lg border p-3">
      <p className="mb-2 flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <FolderTree className="size-3" />
        아카이브 탐색
      </p>
      {tree.map((typeGroup) => (
        <Collapsible key={typeGroup.type}>
          <CollapsibleTrigger className="flex w-full items-center gap-1 py-1 text-sm">
            <ChevronRight className="size-3" />
            {typeGroup.label}
          </CollapsibleTrigger>
          <CollapsibleContent className="pl-4">
            {typeGroup.regions.map((regionGroup) => (
              <Collapsible key={regionGroup.region}>
                <CollapsibleTrigger className="flex w-full items-center gap-1 py-1 text-xs">
                  <ChevronRight className="size-3" />
                  <Globe className="size-3" />
                  {regionGroup.label}
                </CollapsibleTrigger>
                <CollapsibleContent className="pl-4">
                  {regionGroup.documents.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      className="block w-full truncate py-1 text-left text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => onSelect?.(doc.id)}
                    >
                      · {doc.fileName}
                    </button>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            ))}
          </CollapsibleContent>
        </Collapsible>
      ))}
    </aside>
  );
}
