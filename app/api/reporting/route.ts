import { NextRequest, NextResponse } from "next/server";
import { initializeDatabase } from "../../../lib/db";
import { getReporting, MetricKey } from "../../../lib/reporting";

export async function GET(request: NextRequest) {
  try {
    // Inicializar DB si no está
    await initializeDatabase();

    // Parse query params
    const { searchParams } = new URL(request.url);
    const orgId = searchParams.get("orgId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const metricsParam = searchParams.get("metrics");

    if (!orgId || !startDate || !endDate || !metricsParam) {
      return NextResponse.json(
        { error: "Missing required parameters: orgId, startDate, endDate, metrics" },
        { status: 400 },
      );
    }

    const metrics = metricsParam.split(",").map((m) => m.trim());

    // Llamar a la función de reporting
    const result = await getReporting({
      orgId: parseInt(orgId),
      startDate,
      endDate,
      metrics: metrics as MetricKey[],
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Reporting API error:", error);
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.message.includes("Invalid")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
