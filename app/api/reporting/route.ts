import { NextRequest, NextResponse } from "next/server";
import { getReport, type Metric } from "@/lib/reporting";

const VALID_METRICS = new Set<string>([
  "revenue",
  "orders",
  "fees",
  "meta_spend",
  "meta_impressions",
  "google_spend",
  "google_impressions",
  "profit",
  "meta_cpm",
  "google_cpm",
  "average_order_value",
  "roas",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const orgId = searchParams.get("orgId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const metricsParam = searchParams.get("metrics");

  if (!orgId || !startDate || !endDate || !metricsParam) {
    return NextResponse.json(
      { error: "Missing required parameters: orgId, startDate, endDate, metrics" },
      { status: 400 }
    );
  }

  const metrics = metricsParam
    .split(",")
    .map((m) => m.trim())
    .filter((m) => VALID_METRICS.has(m)) as Metric[];

  if (!metrics.length) {
    return NextResponse.json(
      { error: "No valid metrics provided" },
      { status: 400 }
    );
  }

  try {
    const report = await getReport({
      orgId: Number(orgId),
      startDate,
      endDate,
      metrics,
    });

    return NextResponse.json(report);
  } catch (error) {
    console.error("Report error:", error);
    return NextResponse.json(
      { error: "Failed to generate report" },
      { status: 500 }
    );
  }
}
