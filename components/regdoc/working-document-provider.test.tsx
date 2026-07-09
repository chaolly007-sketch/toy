import "fake-indexeddb/auto";
import { readFileSync } from "fs";
import path from "path";
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IDBFactory } from "fake-indexeddb";
import { WorkingDocumentProvider } from "@/components/regdoc/working-document-provider";
import { useWorkingDocument } from "@/hooks/use-working-document";

const FIXTURE_PATH = path.resolve(
  __dirname,
  "../../artifacts/regdoc/evidence/fixtures/sample-standard.pdf"
);

function loadFixtureFile() {
  const bytes = readFileSync(FIXTURE_PATH);
  return new File([bytes], "sample-standard.pdf", { type: "application/pdf" });
}

function TestConsumer() {
  const {
    document,
    hasHydrated,
    archivedDocuments,
    uploadFile,
    setSectionKorean,
    approveDocument,
    resetWorkingDocument,
  } = useWorkingDocument();
  const firstTextSection = document?.sections.find((s) => s.kind === "text");

  return (
    <div>
      <span data-testid="hydrated">{hasHydrated ? "yes" : "no"}</span>
      <span data-testid="has-document">{document ? "yes" : "no"}</span>
      <span data-testid="archive-count">{archivedDocuments.length}</span>
      <button onClick={() => void uploadFile(loadFixtureFile())}>upload</button>
      <button onClick={() => void approveDocument({ region: "eu", type: "standard" })}>approve</button>
      <button onClick={() => void resetWorkingDocument()}>reset</button>
      {firstTextSection && (
        <>
          <span data-testid="ko-body">{firstTextSection.koBody}</span>
          <button onClick={() => setSectionKorean(firstTextSection.id, "AAA")}>edit</button>
        </>
      )}
    </div>
  );
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

describe("WorkingDocumentProvider persistence", () => {
  it("reflects a manual edit immediately and restores it after a remount", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("hydrated")).toHaveTextContent("yes"));
    await user.click(screen.getByRole("button", { name: "upload" }));
    await waitFor(() => expect(screen.getByTestId("ko-body")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: "edit" }));
    expect(screen.getByTestId("ko-body")).toHaveTextContent("AAA");

    // give the persistence effect a tick to flush to IndexedDB
    await waitFor(async () => {
      const { loadWorkingDocument } = await import("@/services/document-store");
      const saved = await loadWorkingDocument();
      expect(saved?.sections.some((s) => s.kind === "text" && s.koBody === "AAA")).toBe(true);
    });

    unmount();

    render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("ko-body")).toHaveTextContent("AAA"));
  });

  it("clears the working view and files the document into the archive on approval", async () => {
    const user = userEvent.setup();
    render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("hydrated")).toHaveTextContent("yes"));
    await user.click(screen.getByRole("button", { name: "upload" }));
    await waitFor(() => expect(screen.getByTestId("has-document")).toHaveTextContent("yes"));

    await user.click(screen.getByRole("button", { name: "approve" }));
    await waitFor(() => expect(screen.getByTestId("has-document")).toHaveTextContent("no"));

    const { listApprovedDocuments, loadWorkingDocument } = await import("@/services/document-store");
    const archived = await listApprovedDocuments();
    expect(archived).toHaveLength(1);
    expect(archived[0]).toMatchObject({
      fileName: "sample-standard.pdf",
      status: "approved",
      tags: { region: "eu", type: "standard" },
    });
    expect(await loadWorkingDocument()).toBeNull();
  });

  it("keeps the approved document in the archive across a remount", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("hydrated")).toHaveTextContent("yes"));
    await user.click(screen.getByRole("button", { name: "upload" }));
    await waitFor(() => expect(screen.getByTestId("has-document")).toHaveTextContent("yes"));
    await user.click(screen.getByRole("button", { name: "approve" }));
    await waitFor(() => expect(screen.getByTestId("archive-count")).toHaveTextContent("1"));

    unmount();

    render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("archive-count")).toHaveTextContent("1"));
    expect(screen.getByTestId("has-document")).toHaveTextContent("no");
  });

  it("지우기 removes the in-progress document from screen and storage, leaving the archive untouched", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("hydrated")).toHaveTextContent("yes"));
    await user.click(screen.getByRole("button", { name: "upload" }));
    await waitFor(() => expect(screen.getByTestId("has-document")).toHaveTextContent("yes"));

    await user.click(screen.getByRole("button", { name: "reset" }));
    await waitFor(() => expect(screen.getByTestId("has-document")).toHaveTextContent("no"));

    const { loadWorkingDocument } = await import("@/services/document-store");
    expect(await loadWorkingDocument()).toBeNull();

    unmount();

    render(
      <WorkingDocumentProvider>
        <TestConsumer />
      </WorkingDocumentProvider>
    );

    await waitFor(() => expect(screen.getByTestId("hydrated")).toHaveTextContent("yes"));
    expect(screen.getByTestId("has-document")).toHaveTextContent("no");
  });
});
