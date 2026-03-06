import { z } from "zod";
import { Organization } from "../database/entities/Organization"; // Ajustá la ruta si es necesario
import { AppDataSource } from "./db";

/**
 * ============================================
 * INTERFACES Y TIPOS (Type Safety)
 * ============================================
 */

/**
 * RawReportRow: Define la estructura exacta de lo que devuelve la query SQL.
 * PostgreSQL devuelve tipos DECIMAL como string en Node.js para evitar pérdida de precisión.
 */
interface RawReportRow {
  date: string;
  meta_spend: string | number;
  meta_impressions: string | number;
  google_spend: string | number;
  google_impressions: string | number;
  revenue: string | number;
  orders: string | number;
  fees: string | number;
  meta_cpm: string | number;
  google_cpm: string | number;
  average_order_value: string | number;
  total_spend: string | number;
  profit: string | number;
}

// Unión de todas las métricas que el challenge permite solicitar
export type MetricKey =
  | "meta_spend"
  | "meta_impressions"
  | "google_spend"
  | "google_impressions"
  | "revenue"
  | "orders"
  | "fees"
  | "meta_cpm"
  | "google_cpm"
  | "average_order_value"
  | "total_spend"
  | "profit"
  | "roas";

/**
 * Schema de validación con Zod para los parámetros de entrada.
 */
export const ReportingParamsSchema = z
  .object({
    orgId: z.coerce.number().int().positive(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato YYYY-MM-DD"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato YYYY-MM-DD"),
    metrics: z.preprocess(
      (val) => (typeof val === "string" ? val.split(",") : val),
      z.array(z.string()).min(1),
    ),
  })
  .refine((data) => new Date(data.startDate) <= new Date(data.endDate), {
    message: "startDate debe ser anterior o igual a endDate",
    path: ["startDate"],
  });

export type ReportingParams = {
  orgId: number;
  startDate: string;
  endDate: string;
  metrics: MetricKey[];
};

export type DailyRow = { date: string } & Partial<Record<MetricKey, number>>;

export type ReportingResult = {
  totals: Partial<Record<MetricKey, number>>;
  daily: DailyRow[];
};

/**
 * ============================================
 * FUNCIÓN PRINCIPAL: getReporting
 * ============================================
 */
export async function getReporting(params: ReportingParams): Promise<ReportingResult> {
  // 1. Validar parámetros
  const { orgId, startDate, endDate, metrics } = params;

  // 2. Obtener organización (para mapear account_ids)
  const org = await AppDataSource.getRepository(Organization).findOneBy({ id: orgId });
  if (!org) {
    throw new Error(`Organization with ID ${orgId} not found`);
  }

  // 3. Query SQL de alta performance usando CTEs y FULL OUTER JOIN
  const rows = await AppDataSource.query<RawReportRow[]>(
    `
    WITH meta_aggregated AS (
      SELECT 
        date,
        SUM(spend) AS meta_spend,
        SUM(impressions) AS meta_impressions
      FROM meta_ads_data
      WHERE account_id = $1 AND date BETWEEN $4 AND $5
      GROUP BY date
    ),
    google_aggregated AS (
      SELECT 
        date,
        SUM(spend) AS google_spend,
        SUM(impressions) AS google_impressions
      FROM google_ads_data
      WHERE account_id = $2 AND date BETWEEN $4 AND $5
      GROUP BY date
    ),
    store_aggregated AS (
      SELECT 
        date,
        SUM(revenue) AS revenue,
        SUM(orders) AS orders,
        SUM(fees) AS fees
      FROM store_data
      WHERE store_id = $3 AND date BETWEEN $4 AND $5
      GROUP BY date
    )
    SELECT
      COALESCE(m.date, g.date, s.date)::text AS date,
      COALESCE(m.meta_spend, 0) AS meta_spend,
      COALESCE(m.meta_impressions, 0) AS meta_impressions,
      COALESCE(g.google_spend, 0) AS google_spend,
      COALESCE(g.google_impressions, 0) AS google_impressions,
      COALESCE(s.revenue, 0) AS revenue,
      COALESCE(s.orders, 0) AS orders,
      COALESCE(s.fees, 0) AS fees,
      -- Cálculos directos en SQL para mayor precisión decimal
      CASE WHEN COALESCE(m.meta_impressions, 0) > 0 
           THEN (COALESCE(m.meta_spend, 0) / m.meta_impressions) * 1000 ELSE 0 END AS meta_cpm,
      CASE WHEN COALESCE(g.google_impressions, 0) > 0 
           THEN (COALESCE(g.google_spend, 0) / g.google_impressions) * 1000 ELSE 0 END AS google_cpm,
      CASE WHEN COALESCE(s.orders, 0) > 0 
           THEN COALESCE(s.revenue, 0) / s.orders ELSE 0 END AS average_order_value,
      (COALESCE(m.meta_spend, 0) + COALESCE(g.google_spend, 0)) AS total_spend,
      (COALESCE(s.revenue, 0) - COALESCE(m.meta_spend, 0) - COALESCE(g.google_spend, 0) - COALESCE(s.fees, 0)) AS profit
    FROM meta_aggregated m
    FULL OUTER JOIN google_aggregated g ON m.date = g.date
    FULL OUTER JOIN store_aggregated s ON COALESCE(m.date, g.date) = s.date
    ORDER BY date ASC
    `,
    [org.meta_account_id, org.google_account_id, org.store_id, startDate, endDate],
  );

  // 4. Procesamiento de datos: Conversión a Number y cálculo de ROAS
  const dailyWithKpis = rows.map((row) => {
    const totalSpend = Number(row.total_spend);
    const revenue = Number(row.revenue);

    // El ROAS se calcula aquí por ser una métrica de ratio sobre totales diarios ya agregados
    const roas = totalSpend > 0 ? revenue / totalSpend : 0;

    return {
      ...row,
      // Convertimos cada valor de la fila a Number (excepto la fecha)
      ...Object.fromEntries(
        Object.entries(row).map(([key, val]) => [key, key === "date" ? val : Number(val)]),
      ),
      roas,
    };
  });

  // 5. Calcular Totales del periodo
  const rawTotals = calculateTotals(dailyWithKpis);

  // 6. Filtrar solo las métricas solicitadas y redondear
  return {
    totals: filterAndRound(rawTotals, metrics),
    daily: dailyWithKpis.map((row) => ({
      date: row.date as string,
      ...filterAndRound(row, metrics),
    })),
  };
}

/**
 * ============================================
 * HELPERS (Lógica de Negocio)
 * ============================================
 */

function calculateTotals(dailyData: Record<string, string | number>[]): Record<string, number> {
  const totals: Record<string, number> = {};
  if (dailyData.length === 0) return totals;

  const metricsToSum = [
    "meta_spend",
    "meta_impressions",
    "google_spend",
    "google_impressions",
    "revenue",
    "orders",
    "fees",
    "total_spend",
    "profit",
  ];

  // Agregamos sumas
  metricsToSum.forEach((metric) => {
    totals[metric] = dailyData.reduce((acc, curr) => acc + (Number(curr[metric]) || 0), 0);
  });

  // Recalculamos ratios sobre los totales agregados (importante: no sumar promedios)
  totals.meta_cpm = totals.meta_impressions > 0 ? (totals.meta_spend / totals.meta_impressions) * 1000 : 0;
  totals.google_cpm =
    totals.google_impressions > 0 ? (totals.google_spend / totals.google_impressions) * 1000 : 0;
  totals.average_order_value = totals.orders > 0 ? totals.revenue / totals.orders : 0;
  totals.roas = totals.total_spend > 0 ? totals.revenue / totals.total_spend : 0;

  return totals;
}

function filterAndRound(data: Record<string, any>, metrics: MetricKey[]): Partial<Record<MetricKey, number>> {
  const result: Partial<Record<MetricKey, number>> = {};

  metrics.forEach((key) => {
    if (key in data) {
      const val = Number(data[key]);
      // Redondeo financiero con corrección de epsilon para evitar errores de coma flotante
      result[key] = Math.round((val + Number.EPSILON) * 100) / 100;
    }
  });

  return result;
}
