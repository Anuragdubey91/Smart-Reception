import { NextResponse } from "next/server";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabasePublic: isSupabaseConfigured(),
    supabaseAdmin: isServiceRoleConfigured(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
    whatsappConfigured: Boolean(
      process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    ),
  });
}
