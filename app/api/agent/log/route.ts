import { NextResponse } from "next/server";
import { createLog } from "@/lib/utils/data";
import { resolveBlock } from "@/lib/utils/time";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.AGENT_API_SECRET;

  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    
    // Support aliases to be highly robust for external AI agent integration
    const task_name = body.task_name || body.task || body.description;
    const duration_minutes = body.duration_minutes || body.duration;
    const timestamp = body.timestamp || body.occurredAt || body.at;

    if (!task_name) {
      return NextResponse.json({ error: "Missing required field: task_name" }, { status: 400 });
    }

    if (duration_minutes === undefined || duration_minutes === null) {
      return NextResponse.json({ error: "Missing required field: duration_minutes" }, { status: 400 });
    }

    const duration = parseInt(duration_minutes, 10);
    if (isNaN(duration) || duration <= 0) {
      return NextResponse.json({ error: "Invalid duration_minutes: must be a positive integer" }, { status: 400 });
    }

    const date = timestamp ? new Date(timestamp) : new Date();
    if (isNaN(date.getTime())) {
      return NextResponse.json({ error: "Invalid timestamp format" }, { status: 400 });
    }

    // Check if logging during active shift.
    // Wait, the prompt says "makes sure not to schedule stuff during the sleep periods, but most importantly, just helps me log stuff"
    // Let's check the active block for the logged timestamp. If sleeping/napping, we can either warn or allow but mark as sleep/nap.
    // The previous system threw a 400 error. Let's do that to prevent logging tasks while sleeping, or allow it but throw warning. Let's prevent it or allow it if the user wants to log retrospectively?
    // Wait, the user can say "just finished cleaning the car, took 10 minutes" retrospectively. But wait, if they log at 2:10pm for a task that took 10 minutes, that task actually happened during the active shift!
    // So checking resolved block makes sense. Let's see: resolveBlock returns status 'active', 'nap' or 'sleep'.
    // If they log it, let's write it to the database. Even if the current status is nap or sleep, we write it! But wait, let's check:
    // User requested: "makes sure not to schedule stuff during the sleep periods, but most importantly, just helps me log stuff. For example today is Monday i can message my agent at 5:30pm and say..."
    // So the API should allow logging, but it will map it to the corresponding block. If it resolves to a nap or sleep period, we map it to that block's parent active block (e.g. nap maps to Morning Lionel, sleep maps to previous Evening Lionel).
    // Our resolveBlock already does this mapping! (Nap maps to Morning Lionel, sleep maps to yesterday's Evening Lionel). So it will always find a valid block key!
    // Let's check: resolveBlock(date).key will always return a valid key (e.g., 'monday-morning' or 'sunday-evening').
    // So we can always log it, which is perfect for retrospective logging!
    const resolved = resolveBlock(date);

    const { log, block, narrative } = await createLog({
      task_name,
      duration_minutes: duration,
      occurredAt: date,
      source: body.source || "agent",
    });

    return NextResponse.json({
      success: true,
      message: narrative,
      log,
      block,
      narrative,
    });
  } catch (err: any) {
    console.error("Log API Error:", err);
    return NextResponse.json({ error: err.message || "Invalid request" }, { status: 400 });
  }
}
