import type { RegDocument } from "@/types/regdoc";
import { deriveToc } from "@/lib/toc";

export function SourceColumn({ document }: { document: RegDocument }) {
  const toc = deriveToc(document.sections);

  return (
    <div data-testid="source-column">
      <nav aria-label="목차 (EN)" data-testid="source-toc">
        {toc.length === 0 ? (
          <p className="text-xs text-muted-foreground">제목 없음</p>
        ) : (
          toc.map((entry) => (
            <a key={entry.sectionId} href={`#en-${entry.sectionId}`}>
              {entry.heading}
            </a>
          ))
        )}
      </nav>
      <div>
        {document.sections.map((section) =>
          section.kind === "text" ? (
            <div key={section.id} id={`en-${section.id}`}>
              {section.enHeading && <h3>{section.enHeading}</h3>}
              <p>{section.enBody}</p>
            </div>
          ) : (
            <div key={section.id} id={`en-${section.id}`}>
              {section.blockImage ? (
                <img src={section.blockImage} alt="원문 표·도표 영역" />
              ) : (
                <p role="note" data-testid="block-placeholder">
                  [{section.blockKind === "table" ? "표" : "이미지"} — 원문 영역 보존 · 번역 제외]
                  {section.suspect && " · 캡처 실패 의심"}
                </p>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
