import { NextResponse } from "next/server";
import { canManageCatalog, getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

type EntityKind =
  | "services"
  | "staff"
  | "resources"
  | "availability_rules"
  | "availability_exceptions"
  | "business_faqs";

const ALLOWED_TABLES: Set<EntityKind> = new Set([
  "services",
  "staff",
  "resources",
  "availability_rules",
  "availability_exceptions",
  "business_faqs",
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  const [services, staff, resources, rules, exceptions, faqs] = await Promise.all([
    supabase.from("services").select("*").eq("business_id", ctx.business.id).order("sort_order"),
    supabase.from("staff").select("*").eq("business_id", ctx.business.id).order("created_at"),
    supabase.from("resources").select("*, staff(name)").eq("business_id", ctx.business.id).order("created_at"),
    supabase.from("availability_rules").select("*").eq("business_id", ctx.business.id).order("day_of_week"),
    supabase.from("availability_exceptions").select("*").eq("business_id", ctx.business.id).order("exception_date"),
    supabase.from("business_faqs").select("*").eq("business_id", ctx.business.id).order("sort_order"),
  ]);

  return NextResponse.json({
    services: services.data ?? [],
    staff: staff.data ?? [],
    resources: resources.data ?? [],
    rules: rules.data ?? [],
    exceptions: exceptions.data ?? [],
    faqs: faqs.data ?? [],
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const ctx = await getAuthenticatedContext(body?.businessId);
  if (!ctx || !ctx.business || !canManageCatalog(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const table = body?.entity as EntityKind;
  if (!ALLOWED_TABLES.has(table)) {
    return NextResponse.json({ error: "Invalid entity type" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const payload = { ...(body.payload || {}), business_id: ctx.business.id };
  delete payload.id;

  const { data, error } = await supabase.from(table).insert(payload).select("*").single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, item: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const ctx = await getAuthenticatedContext(body?.businessId);
  if (!ctx || !ctx.business || !canManageCatalog(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const table = body?.entity as EntityKind;
  if (!ALLOWED_TABLES.has(table) || !body?.id) {
    return NextResponse.json({ error: "Invalid entity or id" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const patch = { ...(body.payload || {}) };
  delete patch.id;
  delete patch.business_id;

  const { data, error } = await supabase
    .from(table)
    .update(patch)
    .eq("id", body.id)
    .eq("business_id", ctx.business.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, item: data });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const ctx = await getAuthenticatedContext(searchParams.get("businessId"));
  if (!ctx || !ctx.business || !canManageCatalog(ctx.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const table = searchParams.get("entity") as EntityKind;
  const id = searchParams.get("id");
  if (!ALLOWED_TABLES.has(table) || !id) {
    return NextResponse.json({ error: "Invalid entity or id" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("business_id", ctx.business.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
