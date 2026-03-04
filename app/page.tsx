import { getReportingData, type Metric } from "@/lib/reporting";
import { Dashboard } from "@/components/dashboard";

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

  const initialData = await getReportingData({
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

      <Dashboard
        initialData={initialData}
        initialStartDate={startDate}
        initialEndDate={endDate}
        initialMetrics={DEFAULT_METRICS}
      />
    </main>
  );
}
