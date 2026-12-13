import { NextResponse } from "next/server";
import { canManageCatalog, getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("business_members")
    .select("*, profiles(full_name, email, phone)")
    .eq("business_id", ctx.business.id)
    .order("created_at");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ members: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const ctx = await getAuthenticatedContext(body?.businessId);
  if (!ctx || !ctx.business || !canManageCatalog(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = String(body?.email || "").trim().toLowerCase();
  const role = String(body?.role || "RECEPTIONIST");
  if (!email || !["ADMIN", "MANAGER", "RECEPTIONIST", "STAFF"].includes(role)) {
    return NextResponse.json({ error: "Valid email and role are required" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const { data: userProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  const { data, error } = await supabase
    .from("business_members")
    .insert({
      business_id: ctx.business.id,
      user_id: userProfile?.id ?? null,
      invited_email: email,
      role,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, member: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business || !canManageCatalog(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from("business_members")
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.business.id)
    .neq("role", "OWNER");

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
