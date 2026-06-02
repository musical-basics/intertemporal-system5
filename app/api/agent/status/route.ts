import { NextResponse } from "next/server";
import { getCurrentContext, getLogs, serializeLog } from "@/lib/utils/data";
import {
  MORNING_START,
  MORNING_END,
  EVENING_START,
  EVENING_END,
  NAP_START,
  NAP_END,
  formatMinute,
} from "@/lib/utils/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.AGENT_API_SECRET;

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const atParam = searchParams.get("datetime") || searchParams.get("at");
    const reference = atParam ? new Date(atParam) : new Date();

    if (isNaN(reference.getTime())) {
      return NextResponse.json({ error: "Invalid date timestamp." }, { status: 400 });
    }

    const ctx = await getCurrentContext(reference);

    // Fetch logs from the trailing 24 hours
    const since = new Date(reference.getTime() - 24 * 60 * 60 * 1000);
    const recent = await getLogs({
      blockKey: ctx.block.key,
      from: since,
      to: reference,
      limit: 10,
    });

    return NextResponse.json({
      ...ctx,
      recentLogs: recent.map((item) => serializeLog(item.log, item.block)),
      schedule: {
        morning: `${formatMinute(MORNING_START)}–${formatMinute(MORNING_END)} (Morning Lionel)`,
        nap: `${formatMinute(NAP_START)}–${formatMinute(NAP_END)} (Nap period — asleep, do not schedule)`,
        evening: `${formatMinute(EVENING_START)}–${formatMinute(EVENING_END)} (Evening Lionel)`,
        sleep: `12am–6am (Sleep period — asleep, do not schedule)`,
      },
      guidance:
        "Lionel is active only during Morning (6am–2pm) and Evening (4pm–12am) shifts. " +
        "Never schedule tasks during the nap (2pm–4pm) or sleep (12am–6am) windows. " +
        "To log a completed task, POST to /api/agent/log with { task_name, duration_minutes, timestamp? }.",
    });
  } catch (err: any) {
    console.error("Status API Error:", err);
    return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
  }
}
