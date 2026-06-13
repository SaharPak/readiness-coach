import { NextRequest, NextResponse } from "next/server";
import { fetchOuraBundle, normalizeBundle, OuraError } from "@/lib/oura";
import { buildBriefing } from "@/lib/rules";
import { demoHistory } from "@/lib/demo";
import type { BriefingResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

// Token resolution order:
//   1. x-oura-token header (sent by the client from localStorage)
//   2. OURA_TOKEN env var (for a single-user self-hosted setup)
function resolveToken(req: NextRequest): string | null {
  const header = req.headers.get("x-oura-token");
  if (header && header.trim()) return header.trim();
  if (process.env.OURA_TOKEN) return process.env.OURA_TOKEN;
  return null;
}

export async function GET(req: NextRequest) {
  const isDemo = req.nextUrl.searchParams.get("demo") === "1";

  if (isDemo) {
    const history = demoHistory(14);
    const payload: BriefingResponse = {
      briefing: buildBriefing(history),
      history,
      demo: true,
    };
    return NextResponse.json(payload);
  }

  const token = resolveToken(req);
  if (!token) {
    return NextResponse.json(
      { error: "No Oura token provided. Connect your token or use demo mode." },
      { status: 401 }
    );
  }

  try {
    const bundle = await fetchOuraBundle(token, 14);
    const history = normalizeBundle(bundle);

    if (history.length === 0) {
      return NextResponse.json(
        { error: "Oura returned no data for the last 14 days." },
        { status: 404 }
      );
    }

    const payload: BriefingResponse = {
      briefing: buildBriefing(history),
      history,
      demo: false,
    };
    return NextResponse.json(payload);
  } catch (err) {
    if (err instanceof OuraError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Unknown error fetching Oura data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
