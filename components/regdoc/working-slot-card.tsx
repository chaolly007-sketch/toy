import { FileClock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WorkingSlotCard({
  fileName,
  approved,
  onOpen,
}: {
  fileName: string;
  approved: boolean;
  onOpen: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-4">
      <FileClock className="size-5 text-muted-foreground" />
      <div className="flex-1">
        <p className="text-sm font-medium">{fileName}</p>
        <p className="text-xs text-muted-foreground">진행 중 문서 — 교정 이어서 하기</p>
      </div>
      <span className="text-xs">{approved ? "승인됨" : "초벌(미승인)"}</span>
      <Button variant="outline" onClick={onOpen}>
        열기
      </Button>
    </div>
  );
}
