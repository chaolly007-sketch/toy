import type { RegDocument } from "@/types/regdoc";
import { deriveToc } from "@/lib/toc";

export function TargetColumn({ document }: { document: RegDocument }) {
  const toc = deriveToc(document.sections);

  return (
    <div data-testid="target-column">
      <div className="mb-2 flex items-center gap-2">
        <span className="text-xs" data-testid="document-status">
          {document.status === "approved" ? "승인됨" : "초벌(미승인)"}
        </span>
      </div>
      <nav aria-label="목차 (KO)" data-testid="target-toc">
        {toc.length === 0 ? (
          <p className="text-xs text-muted-foreground">제목 없음</p>
        ) : (
          toc.map((entry) => (
            <a key={entry.sectionId} href={`#ko-${entry.sectionId}`}>
              {entry.heading}
            </a>
          ))
        )}
      </nav>
      <div>
        {document.sections.map((section) =>
          section.kind === "text" ? (
            <div key={section.id} id={`ko-${section.id}`}>
              {section.enHeading && <h3>{section.enHeading}</h3>}
              {section.koStatus === "failed" ? (
                <p role="alert">번역 실패 — 재시도</p>
              ) : (
                <p>{section.koBody}</p>
              )}
            </div>
          ) : (
            <div key={section.id} id={`ko-${section.id}`}>
              {section.blockImage ? (
                <img src={section.blockImage} alt="원문 표·도표 영역" />
              ) : (
                <p role="note">
                  [{section.blockKind === "table" ? "표" : "이미지"} — 원문 영역 보존 · 번역 제외]
                </p>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
