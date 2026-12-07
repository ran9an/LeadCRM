import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { normalizePhoneDigits } from "@/data/crm-data";

interface IncomingLeadPayload {
  name?: string;
  full_name?: string;
  lead_name?: string;
  phone?: string;
  phone_number?: string;
  mobile?: string;
  email?: string;
  email_id?: string;
  city?: string;
  location?: string;
  source?: string;
  project?: string;
  plotSize?: string;
  plot_size?: string;
  notes?: string;
  message?: string;
  autoAssign?: boolean;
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

  const url = new URL(request.url);
  const name = (body.name || body.full_name || body.lead_name || "").trim();
  const phone = (body.phone || body.phone_number || body.mobile || "").trim();
  const source =
    (body.source || url.searchParams.get("source") || "Website").trim();
  const project =
    (body.project || url.searchParams.get("project") || "Aloka Green County").trim();

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (!name || !phone) {
    await supabase.from("webhook_events").insert({
      source,
      lead_name: name,
      phone,
      project,
      status: "error",
      message: "Missing required name or phone.",
    });
    return NextResponse.json(
      { error: "Both 'name' and 'phone' are required." },
      { status: 400 },
    );
  }

  const normalizedPhone = normalizePhoneDigits(phone);

  // Deduplicate by normalized 10-digit phone number
  if (normalizedPhone.length >= 10) {
    const { data: existing } = await supabase
      .from("leads")
      .select("id, name, assigned_to")
      .eq("phone_normalized", normalizedPhone)
      .limit(1)
      .maybeSingle();

    if (existing) {
      const noteDetail = (body.notes || body.message || "").trim();
      await supabase.from("lead_activities").insert({
        lead_id: existing.id,
        actor_name: source,
        action_type: "repeat_inquiry",
        summary: `Repeat inquiry from ${source} for ${project}${noteDetail ? `: ${noteDetail}` : ""}`,
      });
      await supabase
        .from("leads")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", existing.id);

      await supabase.from("webhook_events").insert({
        source,
        lead_name: name,
        phone,
        project,
        status: "deduplicated",
        lead_id: existing.id,
        message: `Merged repeat inquiry into existing lead ${existing.id}.`,
      });

      return NextResponse.json({
        status: "deduplicated",
        leadId: existing.id,
      });
    }
  }

  // Default to Unassigned queue until leave-aware auto-assignment is configured
  let assignedTo: string | null = null;
  if (body.autoAssign === true) {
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
  const email = (body.email || body.email_id || "").trim();
  const city = (body.city || body.location || "").trim();
  const plotSize = (body.plotSize || body.plot_size || "30×40 (1200 sq.ft)").trim();
  const notes = (body.notes || body.message || "").trim();

  const { error: insertError } = await supabase.from("leads").insert({
    id: leadId,
    name,
    phone,
    email,
    city,
    source,
    stage: "New",
    qualification: "Pending",
    project,
    plot_size: plotSize,
    assigned_to: assignedTo,
    assigned_by: assignedTo ? "Auto-Assigned" : "Webhook Queue",
    assigned_at: "Just now",
    last_call_outcome: "Not Called Yet",
    last_contact: "Not contacted",
    next_follow_up: "Call within 15 mins",
    follow_up_urgency: "Due Today",
    site_visit: { status: "None" },
    notes: notes || `Captured live from ${source}.`,
    avatar_color: "blue",
  });

  if (insertError) {
    await supabase.from("webhook_events").insert({
      source,
      lead_name: name,
      phone,
      project,
      status: "error",
      message: insertError.message,
    });
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  await supabase.from("lead_activities").insert({
    lead_id: leadId,
    actor_name: source,
    action_type: "created",
    summary: `Lead ingested live from ${source} (${project})`,
  });

  await supabase.from("webhook_events").insert({
    source,
    lead_name: name,
    phone,
    project,
    status: "created",
    lead_id: leadId,
    message: `Created ${leadId} in ${assignedTo ? "assigned" : "Unassigned"} queue.`,
  });

  return NextResponse.json({ status: "created", leadId }, { status: 201 });
}
