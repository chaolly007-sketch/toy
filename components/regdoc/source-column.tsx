import type { RegDocument } from "@/types/regdoc";
import { BlockSectionView } from "@/components/regdoc/block-section-view";

export function SourceColumn({ document }: { document: RegDocument }) {
  let previousPage: number | null = null;

  return (
    <div data-testid="source-column">
      {document.sections.map((section) => {
        const showPageDivider = previousPage !== null && section.page !== previousPage;
        previousPage = section.page;

        return (
          <div key={section.id} id={`en-${section.id}`}>
            {showPageDivider && (
              <p className="mt-4 mb-2 border-t pt-2 text-xs text-muted-foreground" data-testid="page-divider">
                — {section.page} 페이지 —
              </p>
            )}
            {section.kind === "text" ? (
              <>
                {section.enHeading && <h3>{section.enHeading}</h3>}
                <p>{section.enBody}</p>
              </>
            ) : (
              <BlockSectionView section={section} />
            )}
          </div>
        );
      })}
    </div>
  );
}
