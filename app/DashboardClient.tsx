"use client";

import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/app/components/ui/table";
import type { MetricKey, ReportingResult } from "@/lib/reporting";
import { useState } from "react";

// ─── Constantes ──────────────────────────────────────────────────────────────

const availableMetrics: { value: MetricKey; label: string }[] = [
  { value: "revenue", label: "Revenue" },
  { value: "meta_spend", label: "Meta Spend" },
  { value: "google_spend", label: "Google Spend" },
  { value: "total_spend", label: "Total Spend" },
  { value: "profit", label: "Profit" },
  { value: "roas", label: "ROAS" },
  { value: "orders", label: "Orders" },
  { value: "average_order_value", label: "Avg Order Value" },
  { value: "meta_cpm", label: "Meta CPM" },
  { value: "google_cpm", label: "Google CPM" },
  { value: "meta_impressions", label: "Meta Impressions" },
  { value: "google_impressions", label: "Google Impressions" },
  { value: "fees", label: "Fees" },
];

// Todas las métricas disponibles — debe coincidir con las que fetchea page.tsx en el SSR
const ALL_METRICS: MetricKey[] = [
  "revenue",
  "meta_spend",
  "google_spend",
  "total_spend",
  "profit",
  "roas",
  "orders",
  "fees",
  "average_order_value",
  "meta_cpm",
  "google_cpm",
  "meta_impressions",
  "google_impressions",
];

const CURRENCY_METRICS = new Set<MetricKey>([
  "revenue",
  "meta_spend",
  "google_spend",
  "total_spend",
  "profit",
  "fees",
  "meta_cpm",
  "google_cpm",
  "average_order_value",
]);

// Ratios: formato fijo con punto decimal, sin locale del sistema
const RATIO_METRICS = new Set<MetricKey>(["roas"]);

// Fechas por defecto — deben coincidir con las de page.tsx (últimos 30 días)
const today = new Date();
const DEFAULT_END = today.toISOString().split("T")[0];
const DEFAULT_START = new Date(new Date().setDate(today.getDate() - 30)).toISOString().split("T")[0];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatCurrency = (value: number) => `$${value.toFixed(2)}`;
const formatRatio = (value: number) => value.toFixed(2);
const formatNumber = (value: number) => value.toLocaleString();

const formatMetric = (metric: MetricKey, value: number) => {
  if (RATIO_METRICS.has(metric)) return formatRatio(value);
  if (CURRENCY_METRICS.has(metric)) return formatCurrency(value);
  return formatNumber(value);
};

// ─── Componente ──────────────────────────────────────────────────────────────

interface DashboardClientProps {
  initialData: ReportingResult;
}

export default function DashboardClient({ initialData }: DashboardClientProps) {
  const [orgId, setOrgId] = useState("1");
  const [startDate, setStartDate] = useState(DEFAULT_START);
  const [endDate, setEndDate] = useState(DEFAULT_END);
  // Arranca con todas seleccionadas — coincide con el SSR inicial que fetchea todas
  const [selectedMetrics, setSelectedMetrics] = useState<MetricKey[]>(ALL_METRICS);
  const [data, setData] = useState<ReportingResult>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ─── Validación client-side ────────────────────────────────────────────────

  const getValidationError = (): string | null => {
    if (!orgId || isNaN(parseInt(orgId)) || parseInt(orgId) <= 0) {
      return "Organization ID must be a positive number.";
    }
    if (!startDate || !endDate) {
      return "Both start date and end date are required.";
    }
    if (new Date(startDate) > new Date(endDate)) {
      return "Start date cannot be later than end date.";
    }
    if (selectedMetrics.length === 0) {
      return "Select at least one metric.";
    }
    return null;
  };

  // ─── Fetch ────────────────────────────────────────────────────────────────

  const loadData = async () => {
    const validationError = getValidationError();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        orgId,
        startDate,
        endDate,
        metrics: selectedMetrics.join(","),
      });
      const response = await fetch(`/api/reporting?${params}`);
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const result: ReportingResult = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading data");
    } finally {
      setLoading(false);
    }
  };

  const handleMetricChange = (metric: MetricKey, checked: boolean) => {
    setSelectedMetrics((prev) => (checked ? [...prev, metric] : prev.filter((m) => m !== metric)));
    setError(null);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="container mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Multi-Channel Reporting Dashboard</h1>

      {/* Controles */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="org-id" className="block text-sm font-medium mb-1">
                Organization ID
              </label>
              <Input
                id="org-id"
                type="number"
                min={1}
                value={orgId}
                onChange={(e) => setOrgId(e.target.value)}
                placeholder="1"
              />
            </div>
            <div>
              <label htmlFor="start-date" className="block text-sm font-medium mb-1">
                Start Date
              </label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="end-date" className="block text-sm font-medium mb-1">
                End Date
              </label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <Button onClick={loadData} disabled={loading} className="mt-6" aria-busy={loading}>
                {loading ? "Loading..." : "Update"}
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Metrics</label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Select metrics">
              {availableMetrics.map((metric) => (
                <label key={metric.value} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedMetrics.includes(metric.value)}
                    onChange={(e) => handleMetricChange(metric.value, e.target.checked)}
                  />
                  <span className="text-sm">{metric.label}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error */}
      {error && (
        <Card className="border-red-200" role="alert">
          <CardContent className="pt-6">
            <p className="text-red-600">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Cards de totales */}
      {selectedMetrics.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {selectedMetrics.map((metric) => (
            <Card key={metric}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">
                  {availableMetrics.find((m) => m.value === metric)?.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatMetric(metric, data.totals[metric] || 0)}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {/* Tabla diaria */}
      {data.daily.length > 0 && selectedMetrics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Daily Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Date</TableHead>
                  {selectedMetrics.map((metric) => (
                    <TableHead key={metric} scope="col">
                      {availableMetrics.find((m) => m.value === metric)?.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.daily.map((row) => (
                  <TableRow key={row.date}>
                    <TableCell>{row.date}</TableCell>
                    {selectedMetrics.map((metric) => (
                      <TableCell key={metric}>{formatMetric(metric, row[metric] || 0)}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
