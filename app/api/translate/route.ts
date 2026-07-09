import { TRANSLATE_ENDPOINT } from "@/config/translation";

interface UnofficialTranslateResponse {
  0?: Array<[string, ...unknown[]]>;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text : "";

  if (text.trim().length === 0) {
    return Response.json({ ok: false }, { status: 400 });
  }

  try {
    const url = `${TRANSLATE_ENDPOINT}&q=${encodeURIComponent(text)}`;
    const upstream = await fetch(url);
    if (!upstream.ok) {
      return Response.json({ ok: false });
    }

    const data = (await upstream.json()) as UnofficialTranslateResponse;
    const translated = data[0]?.map((segment) => segment[0]).join("") ?? "";

    if (translated.length === 0) {
      return Response.json({ ok: false });
    }

    return Response.json({ ok: true, text: translated });
  } catch {
    return Response.json({ ok: false });
  }
}
