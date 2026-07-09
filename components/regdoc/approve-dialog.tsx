"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, BadgeCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { REGIONS, DOC_TYPES } from "@/config/taxonomy";
import type { DocTypeTag, RegionTag } from "@/types/regdoc";

export function ApproveDialog({
  open,
  onOpenChange,
  untranslatedCount,
  initialTags,
  onApprove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  untranslatedCount: number;
  initialTags?: { region: RegionTag; type: DocTypeTag } | null;
  onApprove: (tags: { region: RegionTag; type: DocTypeTag }, confirmedIncomplete: boolean) => void;
}) {
  const [region, setRegion] = useState<RegionTag | "">("");
  const [type, setType] = useState<DocTypeTag | "">("");
  const [confirmedAnyway, setConfirmedAnyway] = useState(false);

  // Re-approval: pre-fill with the document's existing tags so the operator
  // doesn't have to re-select them (spec: 재승인 시 태그 재지정 불필요).
  useEffect(() => {
    if (open) {
      setRegion(initialTags?.region ?? "");
      setType(initialTags?.type ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const tagsMissing = region === "" || type === "";
  const needsConfirmation = untranslatedCount > 0 && !confirmedAnyway;
  const canApprove = !tagsMissing && !needsConfirmation;

  const reset = () => {
    setRegion("");
    setType("");
    setConfirmedAnyway(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BadgeCheck className="size-4" />
            문서 승인
          </DialogTitle>
          <DialogDescription>승인하려면 국가/지역과 유형을 지정해야 합니다.</DialogDescription>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="approve-region">국가/지역</FieldLabel>
          <Select value={region} onValueChange={(v) => setRegion(v as RegionTag)}>
            <SelectTrigger id="approve-region" className="w-full">
              <SelectValue placeholder="선택하세요" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {REGIONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel id="approve-type-label">유형</FieldLabel>
          <ToggleGroup
            type="single"
            aria-labelledby="approve-type-label"
            value={type}
            onValueChange={(v) => setType((v as DocTypeTag) || "")}
          >
            {DOC_TYPES.map((t) => (
              <ToggleGroupItem key={t.value} value={t.value}>
                {t.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>

        {tagsMissing && (
          <p role="alert" className="text-xs text-destructive">
            국가/지역과 유형을 모두 지정해야 승인할 수 있습니다.
          </p>
        )}

        {untranslatedCount > 0 && (
          <div className="flex flex-col gap-2 rounded-lg border p-2 text-xs">
            <p role="alert" className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-3" />
              번역되지 않은 섹션이 {untranslatedCount}개 있습니다. 그래도 승인하시겠습니까?
            </p>
            <div className="flex items-center gap-2">
              <Checkbox
                id="approve-anyway"
                checked={confirmedAnyway}
                onCheckedChange={(v) => setConfirmedAnyway(v === true)}
              />
              <FieldLabel htmlFor="approve-anyway" className="font-normal">
                번역되지 않은 섹션이 있어도 승인합니다
              </FieldLabel>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            disabled={!canApprove}
            onClick={() => {
              if (!canApprove) return;
              onApprove({ region: region as RegionTag, type: type as DocTypeTag }, confirmedAnyway);
              reset();
            }}
          >
            <BadgeCheck data-icon="inline-start" />
            승인
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
