import { z } from "zod";

export const MetricsEnum = z.enum([
  "meta_spend",
  "meta_impressions",
  "google_spend",
  "google_impressions",
  "revenue",
  "orders",
  "fees",
  "meta_cpm",
  "google_cpm",
  "average_order_value",
  "total_spend",
  "profit",
  "roas",
]);

export type MetricType = z.infer<typeof MetricsEnum>;

export const ReportingQuerySchema = z.object({
  orgId: z.coerce.number(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "startDate must be YYYY-MM-DD" })
    .or(z.date()),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "endDate must be YYYY-MM-DD" })
    .or(z.date()),
  metrics: z.array(MetricsEnum).default(["revenue", "meta_spend", "profit"]),
});

export type ReportingQuery = z.infer<typeof ReportingQuerySchema>;

export const MetricTranslations: Record<
  "es" | "en",
  Record<MetricType, string>
> = {
  es: {
    meta_spend: "Gasto en Meta",
    meta_impressions: "Impresiones Meta",
    google_spend: "Gasto en Google",
    google_impressions: "Impresiones Google",
    revenue: "Ingresos",
    orders: "Órdenes",
    fees: "Comisiones",
    meta_cpm: "CPM Meta",
    google_cpm: "CPM Google",
    average_order_value: "Valor Promedio",
    total_spend: "Gasto Total",
    profit: "Ganancia",
    roas: "ROAS",
  },
  en: {
    meta_spend: "Meta Spend",
    meta_impressions: "Meta Impressions",
    google_spend: "Google Spend",
    google_impressions: "Google Impressions",
    revenue: "Revenue",
    orders: "Orders",
    fees: "Fees",
    meta_cpm: "Meta CPM",
    google_cpm: "Google CPM",
    average_order_value: "Average Order Value",
    total_spend: "Total Spend",
    profit: "Profit",
    roas: "ROAS",
  },
};

export const UITranslations = {
  es: {
    title: "Dashboard de Reportes",
    subtitle: "Análisis de rendimiento multi-canal",
    loadingCore: "Cargando el núcleo del Dashboard...",
    updating: "Actualizando reporte...",
    selectMetrics: "Seleccionar Métricas",
    metrics: "Métricas",
    pickDate: "Selecciona una fecha",
    noData: "No hay datos disponibles",
    trendsAndBreakdown: "Tendencias y Desglose Diario",
    trendsAnalysis: "Análisis de Tendencias Diarias",
    breakdownData: "Datos de Desglose Diario",
    date: "Fecha",
  },
  en: {
    title: "Reporting Dashboard",
    subtitle: "Multi-channel performance analysis",
    loadingCore: "Loading Dashboard Core...",
    updating: "Updating report...",
    selectMetrics: "Select Metrics",
    metrics: "Metrics",
    pickDate: "Pick a date",
    noData: "No data available",
    trendsAndBreakdown: "Daily Trends & Breakdown",
    trendsAnalysis: "Daily Trends Analysis",
    breakdownData: "Daily Breakdown Data",
    date: "Date",
  },
};

export function translateMetric(
  metric: string,
  lang: "es" | "en" = "es",
): string {
  // @ts-ignore
  return MetricTranslations[lang][metric] || metric.replace(/_/g, " ");
}

export function t(
  key: keyof (typeof UITranslations)["es"],
  lang: "es" | "en" = "es",
): string {
  return UITranslations[lang][key];
}
