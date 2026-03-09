"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { Metric, ReportingResult } from "@/lib/reporting";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Label } from "./ui/label";
import { DatePicker } from "./ui/date-picker";
import { KpiCard } from "./kpi-card";
import { DailyTable } from "./daily-table";
import { fetchReport } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

const ALL_METRICS: { value: Metric; label: string; group: string; description: string }[] = [
  { value: "revenue", label: "Ingresos", group: "Tienda", description: "Total de ventas generadas en la tienda durante el período seleccionado." },
  { value: "orders", label: "Pedidos", group: "Tienda", description: "Número total de órdenes completadas en la tienda." },
  { value: "fees", label: "Comisiones", group: "Tienda", description: "Comisiones y cargos descontados por la plataforma de ventas." },
  { value: "average_order_value", label: "Ticket Promedio", group: "Tienda", description: "Valor promedio por pedido." },
  { value: "meta_spend", label: "Gasto Meta ADS", group: "Meta Ads", description: "Total invertido en campañas publicitarias de Meta (Facebook e Instagram)." },
  { value: "meta_impressions", label: "Impresiones Meta", group: "Meta Ads", description: "Número de veces que tus anuncios de Meta fueron mostrados a usuarios." },
  { value: "meta_cpm", label: "CPM Meta", group: "Meta Ads", description: "Costo por cada mil impresiones en Meta."},
  { value: "google_spend", label: "Gasto Google ADS", group: "Google Ads", description: "Total invertido en campañas publicitarias de Google Ads." },
  { value: "google_impressions", label: "Impresiones Google", group: "Google Ads", description: "Número de veces que tus anuncios de Google fueron mostrados a usuarios." },
  { value: "google_cpm", label: "CPM Google", group: "Google Ads", description: "Costo por cada mil impresiones en Google." },
  { value: "profit", label: "Ganancia", group: "Derivados", description: "Ganancia neta estimada." },
  { value: "roas", label: "ROAS", group: "Derivados", description: "Retorno sobre la inversión publicitaria." },
];

const CURRENCY_METRICS = new Set<Metric>([
  "revenue",
  "meta_spend",
  "google_spend",
  "profit",
  "fees",
  "meta_cpm",
  "google_cpm",
  "average_order_value",
]);

function formatMetric(metric: Metric, value: number): string {
  if (CURRENCY_METRICS.has(metric)) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  }
  if (metric === "roas") {
    return `${new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)}x`;
  }
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

function metricLabel(m: Metric): string {
  return ALL_METRICS.find((x) => x.value === m)?.label ?? m;
}

function metricDescription(m: Metric): string | undefined {
  return ALL_METRICS.find((x) => x.value === m)?.description;
}

interface Org {
  id: number;
  name: string;
}

interface Props {
  orgs: Org[];
  initialOrgId: number;
  initialReport: ReportingResult;
  initialStartDate: string;
  initialEndDate: string;
  initialMetrics: Metric[];
}

export function ReportDashboard({
  orgs,
  initialOrgId,
  initialReport,
  initialStartDate,
  initialEndDate,
  initialMetrics,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const orgIdFromUrl = searchParams.get("orgId");
  const selectedOrgId = orgIdFromUrl ? Number(orgIdFromUrl) : initialOrgId;
  const selectedOrg = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];

  const startDate = searchParams.get("startDate") ?? initialStartDate;
  const endDate = searchParams.get("endDate") ?? initialEndDate;
  const metricsCleared = searchParams.get("metricsCleared") === "1";
  const metricsFromUrl = searchParams.getAll("metrics");
  const selectedMetrics: Metric[] = metricsCleared
    ? []
    : metricsFromUrl.length > 0
      ? (metricsFromUrl.filter((m) =>
        ALL_METRICS.some((x) => x.value === m)
      ) as Metric[])
      : initialMetrics;

  const updateParams = (
    updates: Partial<{
      orgId: number;
      startDate: string;
      endDate: string;
      metrics: Metric[];
    }>
  ) => {
    const next = new URLSearchParams(searchParams.toString());
    if (updates.orgId !== undefined) next.set("orgId", String(updates.orgId));
    if (updates.startDate !== undefined) next.set("startDate", updates.startDate);
    if (updates.endDate !== undefined) next.set("endDate", updates.endDate);
    if (updates.metrics !== undefined) {
      next.delete("metrics");
      if (updates.metrics.length === 0) {
        next.set("metricsCleared", "1");
      } else {
        next.delete("metricsCleared");
        updates.metrics.forEach((m) => next.append("metrics", m));
      }
    }
    router.replace(`?${next.toString()}`, { scroll: false });
  };

  const toggleMetric = (metric: Metric) => {
    const next = selectedMetrics.includes(metric)
      ? selectedMetrics.filter((m) => m !== metric)
      : [...selectedMetrics, metric];
    updateParams({ metrics: next });
  };

  const { data: report, isFetching, isError } = useQuery({
    queryKey: ["report", selectedOrgId, startDate, endDate, selectedMetrics],
    queryFn: () => fetchReport(selectedOrgId, startDate, endDate, selectedMetrics),
    initialData: initialReport,
    placeholderData: keepPreviousData,
    enabled: selectedMetrics.length > 0 && !!startDate && !!endDate,
  });

  const loading = isFetching;
  const error = isError
    ? "Error al cargar el reporte. Por favor verifica las fechas seleccionadas e intenta de nuevo."
    : null;

  const groups = Array.from(new Set(ALL_METRICS.map((m) => m.group)));

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto p-6 md:p-10 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-2">
              <Label htmlFor="org-select">Organización</Label>
              <Select
                value={String(selectedOrgId)}
                onValueChange={(v) => updateParams({ orgId: Number(v) })}
              >
                <SelectTrigger id="org-select" className="w-[280px]">
                  <SelectValue>{selectedOrg?.name}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {orgs.map((org) => (
                    <SelectItem key={org.id} value={String(org.id)}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap gap-6">
              <div className="flex flex-col gap-2">
                <Label htmlFor="start-date">Fecha de inicio</Label>
                <DatePicker
                  id="start-date"
                  value={startDate}
                  onChange={(v) => updateParams({ startDate: v })}
                  placeholder="Fecha de inicio"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="end-date">Fecha de fin</Label>
                <DatePicker
                  id="end-date"
                  value={endDate}
                  onChange={(v) => updateParams({ endDate: v })}
                  placeholder="Fecha de fin"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <Label>Métricas</Label>
              <div className="flex flex-wrap gap-6">
                {groups.map((group) => (
                  <div key={group} className="flex flex-col gap-2">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {group}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_METRICS.filter((m) => m.group === group).map(
                        ({ value, label }) => {
                          const checked = selectedMetrics.includes(value);
                          return (
                            <Button
                              key={value}
                              variant={checked ? "default" : "outline"}
                              size="sm"
                              onClick={() => toggleMetric(value)}
                            >
                              {label}
                            </Button>
                          );
                        }
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Card className="border-destructive bg-destructive/10">
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {selectedMetrics.length > 0 && (
          <div
            className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 transition-opacity duration-200 ${loading ? "opacity-50 pointer-events-none" : "opacity-100"
              }`}
          >
            {selectedMetrics.map((metric) => {
              const value = report.totals[metric] ?? 0;
              const isProfit = metric === "profit";
              const valueClassName =
                isProfit && value < 0 ? "text-destructive" : "text-foreground";

              return (
                <KpiCard
                  key={metric}
                  label={metricLabel(metric)}
                  value={formatMetric(metric, value)}
                  description={metricDescription(metric)}
                  loading={loading}
                  valueClassName={valueClassName}
                />
              );
            })}
          </div>
        )}

        {selectedMetrics.length > 0 && (
          <DailyTable
            daily={report.daily}
            selectedMetrics={selectedMetrics}
            totals={report.totals}
            formatMetric={formatMetric}
            metricLabel={metricLabel}
            loading={loading}
          />
        )}

        {selectedMetrics.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-sm text-muted-foreground">
                Selecciona al menos una métrica para ver los datos.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
