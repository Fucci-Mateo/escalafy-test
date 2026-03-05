// Etiquetas legibles y formateo de valores para cada métrica
export const METRIC_LABELS: Record<string, string> = {
  meta_spend: "Meta Spend",
  meta_impressions: "Meta Impressions",
  google_spend: "Google Spend",
  google_impressions: "Google Impressions",
  revenue: "Revenue",
  orders: "Orders",
  fees: "Fees",
  meta_cpm: "Meta CPM",
  google_cpm: "Google CPM",
  average_order_value: "Avg Order Value",
  total_spend: "Total Spend",
  profit: "Profit",
  roas: "ROAS",
};

const CURRENCY_METRICS = new Set([
  "meta_spend", "google_spend", "total_spend",
  "revenue", "fees", "profit",
  "meta_cpm", "google_cpm", "average_order_value",
]);

export function formatValue(metric: string, value: number): string {
  if (CURRENCY_METRICS.has(metric)) {
    return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
  }
  if (metric === "roas") return `${value.toFixed(2)}x`;
  return value.toLocaleString("en-US");
}
