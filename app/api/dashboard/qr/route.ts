import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { buildPublicBusinessUrl, generateBusinessQR } from "@/lib/qr/generator";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const publicUrl = buildPublicBusinessUrl(ctx.business.slug, origin);
  const qr = await generateBusinessQR(publicUrl);

  return NextResponse.json({
    slug: ctx.business.slug,
    status: ctx.business.status,
    ...qr,
  });
}
