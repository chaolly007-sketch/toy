import { describe, expect, it } from "vitest";
import { toHonorific } from "@/services/honorific";

describe("toHonorific", () => {
  it("converts a plain-form clause ending to the polite form", () => {
    expect(toHonorific("모든 장치는 고유한 비밀번호를 사용해야 한다.")).toBe(
      "모든 장치는 고유한 비밀번호를 사용해야 합니다."
    );
  });

  it("converts multiple sentences independently", () => {
    const input = "이 조항은 기본 규정을 정의한다. 제조사는 정책을 공개해야 한다.";
    expect(toHonorific(input)).toBe(
      "이 조항은 기본 규정을 정의합니다. 제조사는 정책을 공개해야 합니다."
    );
  });

  it("converts common copula and existential endings", () => {
    expect(toHonorific("이것은 예시이다.")).toBe("이것은 예시입니다.");
    expect(toHonorific("문제가 없다.")).toBe("문제가 없습니다.");
    expect(toHonorific("규정이 있다.")).toBe("규정이 있습니다.");
  });

  it("leaves text without a recognized plain-form ending unchanged", () => {
    expect(toHonorific("감사합니다.")).toBe("감사합니다.");
  });
});
