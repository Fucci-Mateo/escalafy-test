"use client";

import { useState, useCallback, useEffect, useRef } from "react";

type ReportData = {
  totals: Record<string, number>;
  daily: Array<Record<string, string | number>>;
};

// Etiquetas para mostrar en cards y tabla (en la UI mantenemos nombres legibles).
const METRIC_LABELS: Record<string, string> = {
  revenue: "Revenue",
  meta_spend: "Meta Spend",
  google_spend: "Google Spend",
  meta_impressions: "Meta Impressions",
  google_impressions: "Google Impressions",
  orders: "Orders",
  fees: "Fees",
  meta_cpm: "Meta CPM",
  google_cpm: "Google CPM",
  average_order_value: "AOV",
  total_spend: "Total Spend",
  profit: "Profit",
  roas: "ROAS",
};

const TODAS_LAS_METRICAS = Object.keys(METRIC_LABELS);

const defaultStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
};
const defaultEnd = () => new Date().toISOString().slice(0, 10);

type Props = {
  initialData: ReportData;
  defaultMetrics: string[];
  defaultOrgId: number;
  initialError?: string;
};

export default function DashboardClient({
  initialData,
  defaultMetrics,
  defaultOrgId,
  initialError,
}: Props) {
  const [data, setData] = useState<ReportData>(initialData);
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [metrics, setMetrics] = useState<string[]>(defaultMetrics);
  const [orgId, setOrgId] = useState(defaultOrgId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const fetchReport = useCallback(async () => {
    if (metrics.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        orgId: String(orgId),
        startDate,
        endDate,
        metrics: metrics.join(","),
      });
      const res = await fetch(`/api/reporting?${params}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || res.statusText);
      }
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al traer el reporte.");
      console.error("Error al traer el reporte:", e);
    } finally {
      setLoading(false);
    }
  }, [orgId, startDate, endDate, metrics]);

  const toggleMetric = (m: string) => {
    setMetrics((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  // Cuando cambian fechas, org o métricas, pedimos el reporte de nuevo (con un toque de delay para no matar el servidor).
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    if (metrics.length === 0) return;
    const t = setTimeout(fetchReport, 400);
    return () => clearTimeout(t);
  }, [startDate, endDate, orgId, metrics.join(","), fetchReport, metrics.length]);

  const metricKeys = Object.keys(data.totals).length > 0 ? Object.keys(data.totals) : metrics;

  return (
    <div className="container mx-auto p-6 space-y-6 max-w-6xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        Reporting Dashboard
      </h1>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Controles: fechas, org, métricas y botón para actualizar */}
      <section className="rounded-lg border bg-card p-4 space-y-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm text-muted-foreground mb-1">
              Desde
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-1">
              Hasta
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-1">
              Organización
            </label>
            <select
              value={orgId}
              onChange={(e) => setOrgId(Number(e.target.value))}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value={1}>Acme Corp</option>
              <option value={2}>Globex Inc</option>
            </select>
          </div>
          <button
            onClick={fetchReport}
            disabled={loading || metrics.length === 0}
            className="rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium disabled:opacity-50"
            title={metrics.length === 0 ? "Seleccioná al menos una métrica" : undefined}
          >
            {loading ? "Cargando…" : "Actualizar"}
          </button>
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">Métricas a mostrar</p>
          <div className="flex flex-wrap gap-2">
            {TODAS_LAS_METRICAS.map((m) => (
              <label key={m} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={metrics.includes(m)}
                  onChange={() => toggleMetric(m)}
                  className="rounded border"
                />
                {METRIC_LABELS[m] ?? m}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Cards con los totales */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {metricKeys.map((key) => (
          <div
            key={key}
            className="rounded-lg border bg-card p-4 text-card-foreground"
          >
            <p className="text-sm text-muted-foreground">
              {METRIC_LABELS[key] ?? key}
            </p>
            <p className="text-xl font-semibold mt-1">
              {formatMetric(key, data.totals[key] ?? 0)}
            </p>
          </div>
        ))}
      </section>

      {/* Tabla desglose diario */}
      <section className="rounded-lg border bg-card overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="font-medium">Desglose diario</h2>
        </div>
        <div className="overflow-x-auto">
          {data.daily.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground text-center">
              No hay datos para el rango seleccionado.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Fecha</th>
                  {metricKeys.map((key) => (
                    <th key={key} className="text-right p-3 font-medium">
                      {METRIC_LABELS[key] ?? key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.daily.map((row) => (
                  <tr key={row.date as string} className="border-b hover:bg-muted/30">
                    <td className="p-3">{String(row.date)}</td>
                    {metricKeys.map((key) => (
                      <td key={key} className="text-right p-3">
                        {formatMetric(key, Number(row[key] ?? 0))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

function formatMetric(key: string, value: number): string {
  if (key === "roas") return value.toFixed(2);
  if (key.includes("cpm") || key === "average_order_value") return `$${value.toFixed(2)}`;
  if (
    key === "revenue" ||
    key.includes("spend") ||
    key === "profit" ||
    key === "fees"
  )
    return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (key === "orders" || key.includes("impressions")) return value.toLocaleString();
  return String(value);
}
