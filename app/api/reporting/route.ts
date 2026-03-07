import { NextResponse } from "next/server";
import { getReport } from "@/lib/reporting";

// Este endpoint lo usa el cliente cuando cambia fechas o métricas; recibe todo por query.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orgId = searchParams.get("orgId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const metricsParam = searchParams.get("metrics");

  if (!orgId || !startDate || !endDate || !metricsParam) {
    return NextResponse.json(
      { error: "Faltan parámetros: orgId, startDate, endDate y metrics son obligatorios." },
      { status: 400 }
    );
  }

  const orgIdNum = parseInt(orgId, 10);
  if (Number.isNaN(orgIdNum)) {
    return NextResponse.json({ error: "orgId tiene que ser un número." }, { status: 400 });
  }

  const metrics = metricsParam.split(",").map((m) => m.trim()).filter(Boolean);
  if (metrics.length === 0) {
    return NextResponse.json({ error: "Hay que enviar al menos una métrica." }, { status: 400 });
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
    return NextResponse.json(
      { error: "startDate y endDate tienen que estar en formato YYYY-MM-DD." },
      { status: 400 }
    );
  }
  if (startDate > endDate) {
    return NextResponse.json(
      { error: "startDate no puede ser mayor que endDate." },
      { status: 400 }
    );
  }

  try {
    const result = await getReport({
      orgId: orgIdNum,
      startDate,
      endDate,
      metrics,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("Error en reporting:", err);
    return NextResponse.json(
      { error: "Error al generar el reporte." },
      { status: 500 }
    );
  }
}
