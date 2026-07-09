import { DOC_TYPES, REGIONS } from "@/config/taxonomy";
import type { DocTypeTag, RegionTag, RegDocument } from "@/types/regdoc";

export interface ArchiveRegionGroup {
  region: RegionTag;
  label: string;
  documents: RegDocument[];
}

export interface ArchiveTypeGroup {
  type: DocTypeTag;
  label: string;
  regions: ArchiveRegionGroup[];
}

/** Groups approved documents into 유형 → 국가/지역 → 문서, omitting empty region groups. */
export function buildArchiveTree(documents: RegDocument[]): ArchiveTypeGroup[] {
  return DOC_TYPES.map((docType) => {
    const docsOfType = documents.filter((d) => d.tags?.type === docType.value);
    const regions = REGIONS.map((region) => ({
      region: region.value,
      label: region.label,
      documents: docsOfType.filter((d) => d.tags?.region === region.value),
    })).filter((group) => group.documents.length > 0);

    return {
      type: docType.value,
      label: `글로벌 ${docType.label}`,
      regions,
    };
  });
}
