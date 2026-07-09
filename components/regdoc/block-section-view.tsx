import type { BlockSection } from "@/types/regdoc";

export function BlockSectionView({ section }: { section: BlockSection }) {
  if (section.blockKind === "table") {
    if (section.tableRows.length === 0) {
      return (
        <p role="note" data-testid="block-placeholder">
          [표 — 인식된 셀 없음 · 원본 대조 필요]
        </p>
      );
    }
    return (
      <table className="w-full border-collapse text-sm" data-testid="table-block">
        <tbody>
          {section.tableRows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border px-2 py-1">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  if (section.blockImage) {
    return <img src={section.blockImage} alt="원문 이미지 (Figure)" />;
  }

  return (
    <p role="note" data-testid="block-placeholder">
      [이미지 — 원문 영역 보존 · 번역 제외]
      {section.suspect && " · 캡처 실패 의심"}
    </p>
  );
}
