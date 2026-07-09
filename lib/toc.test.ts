import { describe, expect, it } from "vitest";
import { isHeadingText } from "@/lib/toc";

describe("isHeadingText", () => {
  it("matches numbered clause headings", () => {
    expect(isHeadingText("4.1 No universal default passwords")).toBe(true);
    expect(isHeadingText("4 Cyber security provisions")).toBe(true);
  });

  it("rejects unnumbered body text", () => {
    expect(isHeadingText("This document specifies provisions")).toBe(false);
  });
});
