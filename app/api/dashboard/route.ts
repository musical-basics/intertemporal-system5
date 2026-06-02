import { NextResponse } from "next/server";
import { getCurrentContext, getAllBlocks, getLogs, getReportSummary } from "@/lib/utils/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const atParam = searchParams.get("datetime") || searchParams.get("at");
    const reference = atParam ? new Date(atParam) : new Date();

    if (isNaN(reference.getTime())) {
      return NextResponse.json({ error: "Invalid date timestamp." }, { status: 400 });
    }

    const context = await getCurrentContext(reference);
    const blocks = await getAllBlocks();
    const logs = await getLogs({ limit: 50 });
    const report = await getReportSummary();

    return NextResponse.json({
      context,
      blocks,
      logs,
      report,
    });
  } catch (err: any) {
    console.error("Dashboard API Error:", err);
    return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
  }
}
