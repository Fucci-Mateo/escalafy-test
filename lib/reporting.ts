import { prisma } from "./prisma";

export type Metric =
  | "revenue"
  | "orders"
  | "fees"
  | "meta_spend"
  | "meta_impressions"
  | "google_spend"
  | "google_impressions"
  | "profit"
  | "meta_cpm"
  | "google_cpm"
  | "average_order_value"
  | "roas";

export interface ReportingParams {
  orgId: number;
  startDate: string;
  endDate: string;
  metrics: Metric[];
}

export interface DailyRow extends Record<string, number | string> {
  date: string;
}

export interface ReportingResult {
  totals: Record<string, number>;
  daily: DailyRow[];
}

const STORE_METRICS: Metric[] = ["revenue", "orders", "fees"];
const META_METRICS: Metric[] = ["meta_spend", "meta_impressions"];
const GOOGLE_METRICS: Metric[] = ["google_spend", "google_impressions"];

function toNum(val: unknown): number {
  if (val === null || val === undefined) return 0;
  return Number(val);
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getReport(params: ReportingParams): Promise<ReportingResult> {
  const { orgId, startDate, endDate, metrics } = params;

  const start = new Date(startDate);
  const end = new Date(endDate);

  const needsProfit = metrics.includes("profit");
  const needsMetaCpm = metrics.includes("meta_cpm");
  const needsGoogleCpm = metrics.includes("google_cpm");
  const needsAov = metrics.includes("average_order_value");
  const needsRoas = metrics.includes("roas");

  const expandedMetrics = new Set<Metric>(metrics);
  if (needsProfit) {
    expandedMetrics.add("revenue");
    expandedMetrics.add("fees");
    expandedMetrics.add("meta_spend");
    expandedMetrics.add("google_spend");
  }
  if (needsMetaCpm) {
    expandedMetrics.add("meta_spend");
    expandedMetrics.add("meta_impressions");
  }
  if (needsGoogleCpm) {
    expandedMetrics.add("google_spend");
    expandedMetrics.add("google_impressions");
  }
  if (needsAov) {
    expandedMetrics.add("revenue");
    expandedMetrics.add("orders");
  }
  if (needsRoas) {
    expandedMetrics.add("revenue");
    expandedMetrics.add("meta_spend");
    expandedMetrics.add("google_spend");
  }

  const needsStore = STORE_METRICS.some((m) => expandedMetrics.has(m));
  const needsMeta = META_METRICS.some((m) => expandedMetrics.has(m));
  const needsGoogle = GOOGLE_METRICS.some((m) => expandedMetrics.has(m));

  const org = await prisma.organization.findUniqueOrThrow({ where: { id: orgId } });
  
  const [storeRows, metaRows, googleRows] = await Promise.all([
    needsStore
      ? prisma.store_data.groupBy({
          by: ["date"],
          where: { store_id: org.store_id, date: { gte: start, lte: end } },
          _sum: { revenue: true, orders: true, fees: true },
          orderBy: { date: "asc" },
        })
      : [],
    needsMeta
      ? prisma.meta_ads_data.groupBy({
          by: ["date"],
          where: { account_id: org.meta_account_id, date: { gte: start, lte: end } },
          _sum: { spend: true, impressions: true },
          orderBy: { date: "asc" },
        })
      : [],
    needsGoogle
      ? prisma.google_ads_data.groupBy({
          by: ["date"],
          where: { account_id: org.google_account_id, date: { gte: start, lte: end } },
          _sum: { spend: true, impressions: true },
          orderBy: { date: "asc" },
        })
      : [],
  ]);

  const dateMap = new Map<string, Record<string, number>>();
  const getOrCreate = (date: string): Record<string, number> => {
    if (!dateMap.has(date)) dateMap.set(date, {});
    return dateMap.get(date)!;
  };

  for (const row of storeRows) {
    const entry = getOrCreate(formatDate(row.date));
    entry.revenue = toNum(row._sum.revenue);
    entry.orders = toNum(row._sum.orders);
    entry.fees = toNum(row._sum.fees);
  }

  for (const row of metaRows) {
    const entry = getOrCreate(formatDate(row.date));
    entry.meta_spend = toNum(row._sum.spend);
    entry.meta_impressions = toNum(row._sum.impressions);
  }

  for (const row of googleRows) {
    const entry = getOrCreate(formatDate(row.date));
    entry.google_spend = toNum(row._sum.spend);
    entry.google_impressions = toNum(row._sum.impressions);
  }

  if (needsProfit) {
    for (const entry of dateMap.values()) {
      entry.profit =
        (entry.revenue ?? 0) -
        (entry.fees ?? 0) -
        (entry.meta_spend ?? 0) -
        (entry.google_spend ?? 0);
    }
  }

  if (needsMetaCpm) {
    for (const entry of dateMap.values()) {
      const imp = entry.meta_impressions ?? 0;
      entry.meta_cpm = imp > 0 ? ((entry.meta_spend ?? 0) / imp) * 1000 : 0;
    }
  }

  if (needsGoogleCpm) {
    for (const entry of dateMap.values()) {
      const imp = entry.google_impressions ?? 0;
      entry.google_cpm = imp > 0 ? ((entry.google_spend ?? 0) / imp) * 1000 : 0;
    }
  }

  if (needsAov) {
    for (const entry of dateMap.values()) {
      const orders = entry.orders ?? 0;
      entry.average_order_value = orders > 0 ? (entry.revenue ?? 0) / orders : 0;
    }
  }

  if (needsRoas) {
    for (const entry of dateMap.values()) {
      const totalAdSpend = (entry.meta_spend ?? 0) + (entry.google_spend ?? 0);
      entry.roas = totalAdSpend > 0 ? (entry.revenue ?? 0) / totalAdSpend : 0;
    }
  }

  const daily: DailyRow[] = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => {
      const row: DailyRow = { date };
      for (const metric of metrics) {
        row[metric] = data[metric] ?? 0;
      }
      return row;
    });

  const sumFromMap = (key: string) =>
    Array.from(dateMap.values()).reduce((s, e) => s + (e[key] ?? 0), 0);

  const totals: Record<string, number> = {};
  for (const metric of metrics) {
    if (metric === "meta_cpm") {
      const imp = sumFromMap("meta_impressions");
      totals.meta_cpm = imp > 0 ? (sumFromMap("meta_spend") / imp) * 1000 : 0;
    } else if (metric === "google_cpm") {
      const imp = sumFromMap("google_impressions");
      totals.google_cpm = imp > 0 ? (sumFromMap("google_spend") / imp) * 1000 : 0;
    } else if (metric === "average_order_value") {
      const orders = sumFromMap("orders");
      totals.average_order_value = orders > 0 ? sumFromMap("revenue") / orders : 0;
    } else if (metric === "roas") {
      const totalAdSpend = sumFromMap("meta_spend") + sumFromMap("google_spend");
      totals.roas = totalAdSpend > 0 ? sumFromMap("revenue") / totalAdSpend : 0;
    } else {
      totals[metric] = daily.reduce((sum, row) => sum + (row[metric] as number), 0);
    }
  }

  return { totals, daily };
}
