import { NextResponse } from "next/server";
import { chatCompletion } from "@/lib/integrations/opencode-inference";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { model, messages } = body;
    if (!model || !Array.isArray(messages)) {
      return NextResponse.json({ error: "model and messages required" }, { status: 400 });
    }
    const result = await chatCompletion({ model, messages });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
