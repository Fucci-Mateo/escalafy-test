import { getReportingData, type Metric } from "@/lib/reporting";
import { METRIC_LABELS, formatValue } from "@/lib/format";
import { MetricCard } from "@/components/metric-card";
import { DailyTable } from "@/components/daily-table";

const DEFAULT_ORG_ID = 1;

const DEFAULT_METRICS: Metric[] = [
  "revenue", "total_spend", "profit", "roas",
  "meta_spend", "google_spend",
];

// Rango por defecto: últimos 30 días
function getDefaultRange() {
  const end = new Date();
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(start.getDate() - 29);
  return {
    startDate: start.toISOString().split("T")[0],
    endDate: end.toISOString().split("T")[0],
  };
}

export default async function Home() {
  const { startDate, endDate } = getDefaultRange();

  const data = await getReportingData({
    orgId: DEFAULT_ORG_ID,
    startDate,
    endDate,
    metrics: DEFAULT_METRICS,
  });

  return (
    <main className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Reporting Dashboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {startDate} — {endDate}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {DEFAULT_METRICS.map((metric) => (
          <MetricCard
            key={metric}
            label={METRIC_LABELS[metric] ?? metric}
            value={formatValue(metric, data.totals[metric] ?? 0)}
          />
        ))}
      </div>

      <DailyTable metrics={DEFAULT_METRICS} rows={data.daily} />
    </main>
  );
}
