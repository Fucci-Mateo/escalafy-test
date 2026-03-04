import { NextRequest, NextResponse } from "next/server";
import { ReportingQuerySchema } from "@/lib/core/reporting.schema";
import { fetchReportingData } from "@/lib/core/reporting.service";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const orgId = searchParams.get("orgId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const metricsParam = searchParams.get("metrics");

    const payload = {
      orgId,
      startDate,
      endDate,
      metrics: metricsParam ? metricsParam.split(",") : undefined,
    };

    const validation = ReportingQuerySchema.safeParse(payload);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Bad Request", details: validation.error.format() },
        { status: 400 },
      );
    }

    const data = await fetchReportingData(validation.data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
