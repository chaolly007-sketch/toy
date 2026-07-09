import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/translate/route";

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/translate", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("proxies the unofficial endpoint and returns the joined translation", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify([[["안녕하세요 ", "Hello ", null, null]]])))
    );

    const res = await POST(jsonRequest({ text: "Hello" }));
    const data = await res.json();

    expect(data).toEqual({ ok: true, text: "안녕하세요 " });
  });

  it("returns ok:false when the upstream endpoint responds with a non-OK status", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("blocked", { status: 429 })));

    const res = await POST(jsonRequest({ text: "Hello" }));
    const data = await res.json();

    expect(data).toEqual({ ok: false });
  });

  it("returns ok:false when the upstream endpoint throws (network failure)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      })
    );

    const res = await POST(jsonRequest({ text: "Hello" }));
    const data = await res.json();

    expect(data).toEqual({ ok: false });
  });

  it("rejects an empty request body", async () => {
    const res = await POST(jsonRequest({ text: "" }));
    expect(res.status).toBe(400);
  });
});
