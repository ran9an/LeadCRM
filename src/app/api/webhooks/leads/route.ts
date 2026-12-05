import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

interface IncomingLeadPayload {
  name?: string;
  phone?: string;
  email?: string;
  city?: string;
  source?: string;
  project?: string;
  plotSize?: string;
  notes?: string;
  autoAssign?: boolean;
}

function normalizeLast10Digits(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export async function POST(request: Request) {
  const configuredSecret = process.env.CRM_WEBHOOK_SECRET;
  if (configuredSecret) {
    const headerSecret = request.headers.get("x-webhook-secret");
    if (headerSecret !== configuredSecret) {
      return NextResponse.json({ error: "Unauthorized webhook secret." }, { status: 401 });
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      {
        error:
          "Server webhook requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.",
      },
      { status: 503 },
    );
  }

  let body: IncomingLeadPayload;
  try {
    body = (await request.json()) as IncomingLeadPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = body.name?.trim();
  const phone = body.phone?.trim();
  if (!name || !phone) {
    return NextResponse.json(
      { error: "Both 'name' and 'phone' are required." },
      { status: 400 },
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const normalizedPhone = normalizeLast10Digits(phone);
  const source = body.source?.trim() || "Website";
  const project = body.project?.trim() || "Aloka Green County";

  // Deduplicate by normalized 10-digit phone number
  if (normalizedPhone.length >= 10) {
    const { data: existing } = await supabase
      .from("leads")
      .select("id, name, assigned_to")
      .eq("phone_normalized", normalizedPhone)
      .limit(1)
      .maybeSingle();

    if (existing) {
      await supabase.from("lead_activities").insert({
        lead_id: existing.id,
        actor_name: source,
        action_type: "repeat_inquiry",
        summary: `Repeat inquiry from ${source} for ${project}${body.notes ? `: ${body.notes}` : ""}`,
      });
      await supabase
        .from("leads")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", existing.id);

      return NextResponse.json({
        status: "deduplicated",
        leadId: existing.id,
      });
    }
  }

  let assignedTo: string | null = null;
  if (body.autoAssign !== false) {
    const { data: reps } = await supabase
      .from("profiles")
      .select("id, assigned_projects")
      .eq("role", "Sales Representative")
      .eq("is_active", true);

    if (reps && reps.length > 0) {
      const eligible = reps.filter((r) =>
        Array.isArray(r.assigned_projects)
          ? r.assigned_projects.includes(project)
          : false,
      );
      const pool = eligible.length > 0 ? eligible : reps;
      assignedTo = pool[Math.floor(Math.random() * pool.length)].id;
    }
  }

  const leadId = `LD-${Math.floor(3000 + Math.random() * 6999)}`;
  const { error: insertError } = await supabase.from("leads").insert({
    id: leadId,
    name,
    phone,
    email: body.email?.trim() || "",
    city: body.city?.trim() || "",
    source,
    stage: "New",
    qualification: "Pending",
    project,
    plot_size: body.plotSize?.trim() || "30×40 (1200 sq.ft)",
    assigned_to: assignedTo,
    assigned_by: assignedTo ? "Auto-Assigned" : "Webhook Queue",
    assigned_at: "Just now",
    last_call_outcome: "Not Called Yet",
    last_contact: "Not contacted",
    next_follow_up: "Call within 15 mins",
    follow_up_urgency: "Due Today",
    site_visit: { status: "None" },
    notes: body.notes?.trim() || `Captured automatically from ${source}.`,
    avatar_color: "blue",
  });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  await supabase.from("lead_activities").insert({
    lead_id: leadId,
    actor_name: source,
    action_type: "created",
    summary: `Lead ingested from ${source} (${project})`,
  });

  return NextResponse.json({ status: "created", leadId }, { status: 201 });
}
