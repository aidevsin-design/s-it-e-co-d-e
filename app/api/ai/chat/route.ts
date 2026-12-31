import { NextResponse } from "next/server";
import { chat, type Provider } from "@/lib/integrations/model-adapter";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { provider, model, messages } = body;
    if (!model || !Array.isArray(messages)) {
      return NextResponse.json({ error: "model and messages required" }, { status: 400 });
    }
    const p: Provider = provider === "freeai" ? "freeai" : "opencode";
    const result = await chat(p, { model, messages });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
