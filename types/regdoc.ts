export type SectionKind = "text" | "block";

export type KoStatus = "pending" | "ok" | "failed" | "manual";

export interface TextSection {
  id: string;
  order: number;
  page: number;
  kind: "text";
  enHeading: string | null;
  enBody: string;
  koBody: string;
  koStatus: KoStatus;
}

export type BlockKind = "image" | "table";

export interface ImageBlockSection {
  id: string;
  order: number;
  page: number;
  kind: "block";
  blockKind: "image";
  enHeading: null;
  blockImage: string;
  suspect: boolean;
}

export interface TableBlockSection {
  id: string;
  order: number;
  page: number;
  kind: "block";
  blockKind: "table";
  enHeading: null;
  tableRows: string[][];
}

export type BlockSection = ImageBlockSection | TableBlockSection;

export type Section = TextSection | BlockSection;

export type RegionTag = "us" | "eu" | "kr" | "iso_iec" | "etc";
export type DocTypeTag = "law" | "cert" | "standard";

export interface DocumentTags {
  region: RegionTag;
  type: DocTypeTag;
}

export interface ExtractionSummary {
  titleCount: number;
  tableCount: number;
  imageCount: number;
  suspectRegionCount: number;
}

export type DocumentStatus = "draft" | "approved";

export interface RegDocument {
  id: string;
  fileName: string;
  status: DocumentStatus;
  sections: Section[];
  tags: DocumentTags | null;
  approver: string | null;
  extractionSummary: ExtractionSummary;
  createdAt: number;
  approvedAt: number | null;
}

export interface TranslateResult {
  ok: boolean;
  text?: string;
}

export interface Translator {
  translate(text: string): Promise<TranslateResult>;
}

export type ExtractionErrorReason = "not-a-pdf" | "no-text";

export interface ExtractionError {
  reason: ExtractionErrorReason;
}

export interface ExtractionOk {
  fileName: string;
  sections: Section[];
  extractionSummary: ExtractionSummary;
}

export type ExtractionResult =
  | { ok: true; document: ExtractionOk }
  | { ok: false; error: ExtractionError };
