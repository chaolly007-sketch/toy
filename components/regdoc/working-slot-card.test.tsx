import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkingSlotCard } from "@/components/regdoc/working-slot-card";

describe("WorkingSlotCard", () => {
  it("shows the file name, draft status, and calls onOpen when clicked", async () => {
    const onOpen = vi.fn();
    render(<WorkingSlotCard fileName="sample.pdf" approved={false} onOpen={onOpen} />);

    expect(screen.getByText("sample.pdf")).toBeInTheDocument();
    expect(screen.getByText("초벌(미승인)")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "열기" }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
