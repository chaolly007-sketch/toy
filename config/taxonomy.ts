import type { DocTypeTag, RegionTag } from "@/types/regdoc";

export const REGIONS: Array<{ value: RegionTag; label: string }> = [
  { value: "us", label: "미국" },
  { value: "eu", label: "유럽(EU)" },
  { value: "kr", label: "한국" },
  { value: "iso_iec", label: "국제(ISO/IEC)" },
  { value: "etc", label: "기타" },
];

export const DOC_TYPES: Array<{ value: DocTypeTag; label: string }> = [
  { value: "law", label: "법" },
  { value: "cert", label: "인증" },
  { value: "standard", label: "표준" },
];

export function regionLabel(value: RegionTag): string {
  return REGIONS.find((r) => r.value === value)?.label ?? value;
}

export function docTypeLabel(value: DocTypeTag): string {
  return DOC_TYPES.find((t) => t.value === value)?.label ?? value;
}
