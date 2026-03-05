import { NextRequest } from "next/server";
import { getReportingData, type Metric } from "@/lib/reporting";

// GET /api/reporting?orgId=1&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&metrics=revenue,profit
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;

  const orgId = searchParams.get("orgId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const metricsParam = searchParams.get("metrics");

  if (!orgId || !startDate || !endDate || !metricsParam) {
    return Response.json(
      { error: "Missing required params: orgId, startDate, endDate, metrics" },
      { status: 400 },
    );
  }

  const metrics = metricsParam.split(",") as Metric[];

  try {
    const data = await getReportingData({
      orgId: Number(orgId),
      startDate,
      endDate,
      metrics,
    });
    return Response.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return Response.json({ error: message }, { status: 500 });
  }
}
