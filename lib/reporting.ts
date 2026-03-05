import pool from "./db";

// Tipos públicos del módulo de reporting
export type Metric =
  | "meta_spend" | "meta_impressions"
  | "google_spend" | "google_impressions"
  | "revenue" | "orders" | "fees"
  | "meta_cpm" | "google_cpm" | "average_order_value"
  | "total_spend" | "profit" | "roas";

export interface ReportingParams {
  orgId: number;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;   // "YYYY-MM-DD"
  metrics: Metric[];
}

export interface ReportingResult {
  totals: Record<string, number>;
  daily: Array<{ date: string; [key: string]: number | string }>;
}

const RAW_METRICS = new Set<Metric>([
  "meta_spend", "meta_impressions",
  "google_spend", "google_impressions",
  "revenue", "orders", "fees",
]);

// Aplica fórmulas sobre una fila de métricas crudas y devuelve solo las pedidas
function computeMetrics(
  raw: Record<string, number>,
  metrics: Metric[],
): Record<string, number> {
  const result: Record<string, number> = {};

  for (const metric of metrics) {
    switch (metric) {
      case "meta_spend":
      case "meta_impressions":
      case "google_spend":
      case "google_impressions":
      case "revenue":
      case "orders":
      case "fees":
        result[metric] = raw[metric];
        break;
      case "meta_cpm":
        result[metric] =
          raw.meta_impressions > 0
            ? (raw.meta_spend / raw.meta_impressions) * 1000
            : 0;
        break;
      case "google_cpm":
        result[metric] =
          raw.google_impressions > 0
            ? (raw.google_spend / raw.google_impressions) * 1000
            : 0;
        break;
      case "average_order_value":
        result[metric] = raw.orders > 0 ? raw.revenue / raw.orders : 0;
        break;
      case "total_spend":
        result[metric] = raw.meta_spend + raw.google_spend;
        break;
      case "profit":
        result[metric] =
          raw.revenue - raw.meta_spend - raw.google_spend - raw.fees;
        break;
      case "roas": {
        const spend = raw.meta_spend + raw.google_spend;
        result[metric] = spend > 0 ? raw.revenue / spend : 0;
        break;
      }
    }
  }

  return result;
}

// Agrega datos de Meta, Google y Store por día para una organización y rango de fechas
export async function getReportingData({
  orgId,
  startDate,
  endDate,
  metrics,
}: ReportingParams): Promise<ReportingResult> {
  const orgResult = await pool.query<{
    meta_account_id: string;
    google_account_id: string;
    store_id: string;
  }>(
    `SELECT meta_account_id, google_account_id, store_id
     FROM organization
     WHERE id = $1`,
    [orgId],
  );

  if (orgResult.rows.length === 0) {
    throw new Error(`Organization with id ${orgId} not found`);
  }

  const { meta_account_id, google_account_id, store_id } = orgResult.rows[0];

  // Date spine + LEFT JOIN de las 3 fuentes; COALESCE convierte NULLs en 0
  const rawResult = await pool.query<Record<string, number>>(
    `WITH date_spine AS (
       SELECT generate_series($1::date, $2::date, '1 day'::interval)::date AS date
     ),
     meta AS (
       SELECT date, spend AS meta_spend, impressions AS meta_impressions
       FROM meta_ads_data
       WHERE account_id = $3 AND date BETWEEN $1 AND $2
     ),
     google AS (
       SELECT date, spend AS google_spend, impressions AS google_impressions
       FROM google_ads_data
       WHERE account_id = $4 AND date BETWEEN $1 AND $2
     ),
     store AS (
       SELECT date, revenue, orders, fees
       FROM store_data
       WHERE store_id = $5 AND date BETWEEN $1 AND $2
     )
     SELECT
       ds.date::text                               AS date,
       COALESCE(m.meta_spend,         0)::float   AS meta_spend,
       COALESCE(m.meta_impressions,   0)::float   AS meta_impressions,
       COALESCE(g.google_spend,       0)::float   AS google_spend,
       COALESCE(g.google_impressions, 0)::float   AS google_impressions,
       COALESCE(s.revenue,            0)::float   AS revenue,
       COALESCE(s.orders,             0)::float   AS orders,
       COALESCE(s.fees,               0)::float   AS fees
     FROM date_spine ds
     LEFT JOIN meta   m ON m.date = ds.date
     LEFT JOIN google g ON g.date = ds.date
     LEFT JOIN store  s ON s.date = ds.date
     ORDER BY ds.date`,
    [startDate, endDate, meta_account_id, google_account_id, store_id],
  );

  const daily = rawResult.rows.map((row) => ({
    date: row.date as unknown as string,
    ...computeMetrics(row, metrics),
  }));

  // Sumar crudos del período completo para calcular totals de ratios correctamente
  const rawTotals = rawResult.rows.reduce(
    (acc, row) => {
      for (const key of Object.keys(acc) as Metric[]) {
        acc[key] += (row[key] as number) ?? 0;
      }
      return acc;
    },
    {
      meta_spend: 0, meta_impressions: 0,
      google_spend: 0, google_impressions: 0,
      revenue: 0, orders: 0, fees: 0,
    } as Record<string, number>,
  );

  const totals = computeMetrics(rawTotals, metrics);

  return { totals, daily };
}
