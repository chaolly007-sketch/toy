import type { ExtractionErrorReason } from "@/types/regdoc";

export function extractionErrorMessage(reason: ExtractionErrorReason): string {
  switch (reason) {
    case "not-a-pdf":
      return "PDF 파일만 업로드할 수 있습니다.";
    case "no-text":
      return "이 PDF에서 텍스트를 추출할 수 없습니다 (스캔본일 수 있음).";
  }
}
