import { NextResponse } from "next/server";
import { aiChatRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";
import { handleReceptionistMessage } from "@/lib/ai/receptionist";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`ai_chat:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a moment before sending another message." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = aiChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat request", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await handleReceptionistMessage(parsed.data);
  return NextResponse.json(result, { status: result.ok || result.providerUsed === "NONE" ? 200 : 400 });
}
