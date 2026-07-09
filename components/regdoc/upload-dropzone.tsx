"use client";

import { useRef } from "react";
import { FileUp, FolderOpen, AlertCircle } from "lucide-react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useWorkingDocument } from "@/hooks/use-working-document";
import { extractionErrorMessage } from "@/lib/extraction-messages";

export function UploadDropzone() {
  const { uploadFile, status, error } = useWorkingDocument();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{extractionErrorMessage(error)}</AlertDescription>
        </Alert>
      )}
      <Empty
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
      >
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileUp />
          </EmptyMedia>
          <EmptyTitle>영문 규제·표준 PDF를 여기에 끌어다 놓거나</EmptyTitle>
          <EmptyDescription>
            텍스트 기반 PDF만 지원 (스캔본 불가) · 업로드 시 추출→번역이 자동으로 시작됩니다
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            onClick={() => inputRef.current?.click()}
            disabled={status === "extracting"}
          >
            <FolderOpen data-icon="inline-start" />
            파일 선택
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            className="sr-only"
            aria-label="PDF 파일 선택"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </EmptyContent>
      </Empty>
    </div>
  );
}
