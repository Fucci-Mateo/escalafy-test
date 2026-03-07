import { pool } from "./db";

// Métricas que aceptamos; el resto se ignora para no meter cualquier string.
const METRICAS_VALIDAS = new Set([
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

export type ReportParams = {
  orgId: number;
  startDate: string;
  endDate: string;
  metrics: string[];
};

export type ReportResult = {
  totals: Record<string, number>;
  daily: Array<Record<string, string | number>>;
};

type RowMeta = { date: string; spend: number; impressions: number };
type RowGoogle = { date: string; spend: number; impressions: number };
type RowStore = { date: string; revenue: number; orders: number; fees: number };

/** Datos crudos por fecha para una org; acá se arma el mapa día -> valores. */
function datosPorDia(
  start: string,
  end: string,
  meta: RowMeta[],
  google: RowGoogle[],
  store: RowStore[]
): Map<string, { meta: RowMeta | null; google: RowGoogle | null; store: RowStore | null }> {
  const map = new Map<
    string,
    { meta: RowMeta | null; google: RowGoogle | null; store: RowStore | null }
  >();
  const metaPorFecha = new Map(meta.map((r) => [r.date, r]));
  const googlePorFecha = new Map(google.map((r) => [r.date, r]));
  const storePorFecha = new Map(store.map((r) => [r.date, r]));

  const [y0, m0, d0] = start.split("-").map(Number);
  const [y1, m1, d1] = end.split("-").map(Number);
  const from = new Date(y0, m0 - 1, d0);
  const to = new Date(y1, m1 - 1, d1);

  for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    map.set(dateStr, {
      meta: metaPorFecha.get(dateStr) ?? null,
      google: googlePorFecha.get(dateStr) ?? null,
      store: storePorFecha.get(dateStr) ?? null,
    });
  }
  return map;
}

/** Arma un objeto con todas las métricas posibles para un día (solo usamos las pedidas después). */
function metricasDelDia(
  date: string,
  meta: RowMeta | null,
  google: RowGoogle | null,
  store: RowStore | null
): Record<string, number> {
  const metaSpend = meta?.spend ?? 0;
  const metaImpr = meta?.impressions ?? 0;
  const googleSpend = google?.spend ?? 0;
  const googleImpr = google?.impressions ?? 0;
  const revenue = store?.revenue ?? 0;
  const orders = store?.orders ?? 0;
  const fees = store?.fees ?? 0;

  const totalSpend = metaSpend + googleSpend;
  // Si no hay impresiones evitamos el division por cero
  const metaCpm = metaImpr > 0 ? (metaSpend / metaImpr) * 1000 : 0;
  const googleCpm = googleImpr > 0 ? (googleSpend / googleImpr) * 1000 : 0;
  const aov = orders > 0 ? revenue / orders : 0;
  const profit = revenue - metaSpend - googleSpend - fees;
  const roas = totalSpend > 0 ? revenue / totalSpend : 0;

  return {
    meta_spend: metaSpend,
    meta_impressions: metaImpr,
    google_spend: googleSpend,
    google_impressions: googleImpr,
    revenue,
    orders,
    fees,
    meta_cpm: Math.round(metaCpm * 100) / 100,
    google_cpm: Math.round(googleCpm * 100) / 100,
    average_order_value: Math.round(aov * 100) / 100,
    total_spend: totalSpend,
    profit: Math.round(profit * 100) / 100,
    roas: Math.round(roas * 100) / 100,
  };
}

/**
 * Función de reporting reutilizable: se usa en el server component para la carga inicial
 * y también la expone el endpoint /api/reporting para el cliente.
 */
export async function getReport(params: ReportParams): Promise<ReportResult> {
  const { orgId, startDate, endDate, metrics } = params;
  const filtradas = metrics.filter((m) => METRICAS_VALIDAS.has(m));
  if (filtradas.length === 0) {
    return { totals: {}, daily: [] };
  }

  const orgResult = await pool.query(
    "SELECT meta_account_id, google_account_id, store_id FROM organization WHERE id = $1",
    [orgId]
  );
  if (orgResult.rows.length === 0) {
    return { totals: {}, daily: [] };
  }
  const org = orgResult.rows[0] as {
    meta_account_id: string;
    google_account_id: string;
    store_id: string;
  };

  const [metaResult, googleResult, storeResult] = await Promise.all([
    pool.query<RowMeta>(
      `SELECT date::text as date, spend::float, impressions FROM meta_ads_data
       WHERE account_id = $1 AND date >= $2::date AND date <= $3::date
       ORDER BY date`,
      [org.meta_account_id, startDate, endDate]
    ),
    pool.query<RowGoogle>(
      `SELECT date::text as date, spend::float, impressions FROM google_ads_data
       WHERE account_id = $1 AND date >= $2::date AND date <= $3::date
       ORDER BY date`,
      [org.google_account_id, startDate, endDate]
    ),
    pool.query<RowStore>(
      `SELECT date::text as date, revenue::float, orders, fees::float FROM store_data
       WHERE store_id = $1 AND date >= $2::date AND date <= $3::date
       ORDER BY date`,
      [org.store_id, startDate, endDate]
    ),
  ]);

  const porDia = datosPorDia(
    startDate,
    endDate,
    metaResult.rows,
    googleResult.rows,
    storeResult.rows
  );

  const daily: Array<Record<string, string | number>> = [];
  const sumas: Record<string, number> = {};
  for (const m of filtradas) sumas[m] = 0;

  for (const [date, row] of Array.from(porDia.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    const todas = metricasDelDia(date, row.meta, row.google, row.store);
    const fila: Record<string, string | number> = { date };
    for (const m of filtradas) {
      const val = todas[m];
      fila[m] = val;
      sumas[m] += val;
    }
    daily.push(fila);
  }

  // Para totales, algunas métricas son promedios o ratios: CPM y AOV y ROAS se recalculan desde los totales.
  const totals: Record<string, number> = {};
  const totalMetaSpend = daily.reduce((s, r) => s + (Number(r.meta_spend) || 0), 0);
  const totalMetaImpr = daily.reduce((s, r) => s + (Number(r.meta_impressions) || 0), 0);
  const totalGoogleSpend = daily.reduce((s, r) => s + (Number(r.google_spend) || 0), 0);
  const totalGoogleImpr = daily.reduce((s, r) => s + (Number(r.google_impressions) || 0), 0);
  const totalRevenue = daily.reduce((s, r) => s + (Number(r.revenue) || 0), 0);
  const totalOrders = daily.reduce((s, r) => s + (Number(r.orders) || 0), 0);
  const totalSpendGlobal = totalMetaSpend + totalGoogleSpend;

  for (const m of filtradas) {
    if (m === "meta_cpm")
      totals[m] = totalMetaImpr > 0 ? Math.round((totalMetaSpend / totalMetaImpr) * 1000 * 100) / 100 : 0;
    else if (m === "google_cpm")
      totals[m] = totalGoogleImpr > 0 ? Math.round((totalGoogleSpend / totalGoogleImpr) * 1000 * 100) / 100 : 0;
    else if (m === "average_order_value")
      totals[m] = totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0;
    else if (m === "roas")
      totals[m] = totalSpendGlobal > 0 ? Math.round((totalRevenue / totalSpendGlobal) * 100) / 100 : 0;
    else totals[m] = Math.round(sumas[m] * 100) / 100;
  }

  return { totals, daily };
}
