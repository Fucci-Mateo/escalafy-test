import { db } from "../db";
import { sql } from "drizzle-orm";
import { ReportingQuerySchema, MetricType } from "./reporting.schema";

interface DailyRow {
  date: string;
  [key: string]: string | number;
}

export function calculateDerivedMetrics(
  dailyDataArray: any[],
  requestedMetrics: MetricType[],
) {
  const daily: DailyRow[] = [];
  const totals: Record<string, number> = {};

  // Inicializar totales
  requestedMetrics.forEach((m) => (totals[m] = 0));

  // Acumuladores brutos sumados para calcular los promedios totales finales
  let sum_meta_spend = 0;
  let sum_meta_impressions = 0;
  let sum_google_spend = 0;
  let sum_google_impressions = 0;
  let sum_revenue = 0;
  let sum_orders = 0;
  let sum_total_spend = 0;
  let sum_fees = 0;

  dailyDataArray.forEach((row) => {
    const raw_meta_spend = parseFloat(row.meta_spend || "0");
    const raw_meta_impressions = parseInt(row.meta_impressions || "0", 10);
    const raw_google_spend = parseFloat(row.google_spend || "0");
    const raw_google_impressions = parseInt(row.google_impressions || "0", 10);
    const raw_revenue = parseFloat(row.revenue || "0");
    const raw_orders = parseInt(row.orders || "0", 10);
    const raw_fees = parseFloat(row.fees || "0");

    sum_meta_spend += raw_meta_spend;
    sum_meta_impressions += raw_meta_impressions;
    sum_google_spend += raw_google_spend;
    sum_google_impressions += raw_google_impressions;
    sum_revenue += raw_revenue;
    sum_orders += raw_orders;
    sum_fees += raw_fees;

    const total_spend = raw_meta_spend + raw_google_spend;
    const profit = raw_revenue - raw_meta_spend - raw_google_spend - raw_fees;
    sum_total_spend += total_spend;

    const meta_cpm =
      raw_meta_impressions > 0
        ? (raw_meta_spend / raw_meta_impressions) * 1000
        : 0;
    const google_cpm =
      raw_google_impressions > 0
        ? (raw_google_spend / raw_google_impressions) * 1000
        : 0;
    const average_order_value = raw_orders > 0 ? raw_revenue / raw_orders : 0;
    const roas = total_spend > 0 ? raw_revenue / total_spend : 0;

    const fullMetrics: Record<string, number | string> = {
      date: row.date,
      meta_spend: raw_meta_spend,
      meta_impressions: raw_meta_impressions,
      google_spend: raw_google_spend,
      google_impressions: raw_google_impressions,
      revenue: raw_revenue,
      orders: raw_orders,
      fees: raw_fees,
      meta_cpm,
      google_cpm,
      average_order_value,
      total_spend,
      profit,
      roas,
    };

    const finalRow: DailyRow = { date: row.date };
    requestedMetrics.forEach((metric) => {
      finalRow[metric] = fullMetrics[metric];
    });

    daily.push(finalRow);
  });

  // Calcular los totales de manera segura (evitando promedios de promedios)
  const fullTotals: Record<string, number> = {
    meta_spend: sum_meta_spend,
    meta_impressions: sum_meta_impressions,
    google_spend: sum_google_spend,
    google_impressions: sum_google_impressions,
    revenue: sum_revenue,
    orders: sum_orders,
    fees: sum_fees,
    meta_cpm:
      sum_meta_impressions > 0
        ? (sum_meta_spend / sum_meta_impressions) * 1000
        : 0,
    google_cpm:
      sum_google_impressions > 0
        ? (sum_google_spend / sum_google_impressions) * 1000
        : 0,
    average_order_value: sum_orders > 0 ? sum_revenue / sum_orders : 0,
    total_spend: sum_total_spend,
    profit: sum_revenue - sum_total_spend - sum_fees,
    roas: sum_total_spend > 0 ? sum_revenue / sum_total_spend : 0,
  };

  requestedMetrics.forEach((metric) => {
    totals[metric] = fullTotals[metric];
  });

  return { totals, daily };
}

export async function fetchReportingData(rawQuery: unknown) {
  const query = ReportingQuerySchema.parse(rawQuery);
  const { orgId, startDate, endDate, metrics } = query;

  const start =
    startDate instanceof Date
      ? startDate.toISOString().split("T")[0]
      : startDate.split("T")[0];
  const end =
    endDate instanceof Date
      ? endDate.toISOString().split("T")[0]
      : endDate.split("T")[0];

  // Fetch Organization Account IDs
  const orgResult = await db.execute(sql`
    SELECT meta_account_id, google_account_id, store_id 
    FROM organization WHERE id = ${orgId} LIMIT 1
  `);

  if (orgResult.rows.length === 0) {
    throw new Error("Organization not found");
  }

  const { meta_account_id, google_account_id, store_id } = orgResult.rows[0];

  const rawData = await db.execute(sql`
    WITH date_series AS (
      SELECT generate_series(${start}::date, ${end}::date, '1 day'::interval)::date AS date
    ),
    meta_agg AS (
      SELECT date, 
             SUM(spend) as meta_spend, 
             SUM(impressions) as meta_impressions
      FROM meta_ads_data
      WHERE account_id = ${meta_account_id}
        AND date >= ${start}::date AND date <= ${end}::date
      GROUP BY date
    ),
    google_agg AS (
      SELECT date, 
             SUM(spend) as google_spend, 
             SUM(impressions) as google_impressions
      FROM google_ads_data
      WHERE account_id = ${google_account_id}
        AND date >= ${start}::date AND date <= ${end}::date
      GROUP BY date
    ),
    store_agg AS (
      SELECT date, 
             SUM(revenue) as revenue, 
             SUM(orders) as orders, 
             SUM(fees) as fees
      FROM store_data
      WHERE store_id = ${store_id}
        AND date >= ${start}::date AND date <= ${end}::date
      GROUP BY date
    )
    SELECT 
      to_char(ds.date, 'YYYY-MM-DD') as date,
      COALESCE(m.meta_spend, 0)::numeric as meta_spend,
      COALESCE(m.meta_impressions, 0)::integer as meta_impressions,
      COALESCE(g.google_spend, 0)::numeric as google_spend,
      COALESCE(g.google_impressions, 0)::integer as google_impressions,
      COALESCE(s.revenue, 0)::numeric as revenue,
      COALESCE(s.orders, 0)::integer as orders,
      COALESCE(s.fees, 0)::numeric as fees
    FROM date_series ds
    LEFT JOIN meta_agg m ON ds.date = m.date
    LEFT JOIN google_agg g ON ds.date = g.date
    LEFT JOIN store_agg s ON ds.date = s.date
    ORDER BY ds.date ASC
  `);

  return calculateDerivedMetrics(rawData.rows, metrics);
}
