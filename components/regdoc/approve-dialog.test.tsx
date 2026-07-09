import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApproveDialog } from "@/components/regdoc/approve-dialog";

async function selectRegionAndType(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("combobox", { name: "국가/지역" }));
  await user.click(await screen.findByRole("option", { name: "유럽(EU)" }));
  await user.click(screen.getByRole("radio", { name: "표준" }));
}

describe("ApproveDialog", () => {
  it("blocks approval and shows guidance when tags are not set", async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<ApproveDialog open onOpenChange={() => {}} untranslatedCount={0} onApprove={onApprove} />);

    expect(screen.getByText("국가/지역과 유형을 모두 지정해야 승인할 수 있습니다.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /승인/ }));
    expect(onApprove).not.toHaveBeenCalled();
  });

  it("approves with the selected region and type once both are set", async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<ApproveDialog open onOpenChange={() => {}} untranslatedCount={0} onApprove={onApprove} />);

    await selectRegionAndType(user);
    await user.click(screen.getByRole("button", { name: /승인/ }));

    expect(onApprove).toHaveBeenCalledWith({ region: "eu", type: "standard" }, false);
  });

  it("shows the untranslated-section warning and blocks approval until confirmed", async () => {
    const user = userEvent.setup();
    const onApprove = vi.fn();
    render(<ApproveDialog open onOpenChange={() => {}} untranslatedCount={2} onApprove={onApprove} />);

    expect(screen.getByText(/번역되지 않은 섹션이 2개 있습니다/)).toBeInTheDocument();

    await selectRegionAndType(user);
    await user.click(screen.getByRole("button", { name: /승인/ }));
    expect(onApprove).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox", { name: "번역되지 않은 섹션이 있어도 승인합니다" }));
    await user.click(screen.getByRole("button", { name: /승인/ }));
    expect(onApprove).toHaveBeenCalledWith({ region: "eu", type: "standard" }, true);
  });
});
