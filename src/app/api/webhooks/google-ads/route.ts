import { NextResponse } from "next/server";
import {
  getCorsHeaders,
  handleStandardWebhookPost,
} from "@/lib/crm/ingest-lead";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(request) });
}

export async function POST(request: Request) {
  return handleStandardWebhookPost(request, { forcedSource: "Google Ads" });
}
