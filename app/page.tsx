import { getReport } from "@/lib/reporting";
import DashboardClient from "./components/DashboardClient";

// Rango por defecto: últimos 30 días.
function getDefaultDates() {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 30);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default async function Home() {
  const { startDate, endDate } = getDefaultDates();
  const defaultMetrics = ["revenue", "meta_spend", "google_spend", "profit", "roas"];

  let initialData = { totals: {} as Record<string, number>, daily: [] as Array<Record<string, string | number>> };
  let initialError: string | undefined;

  try {
    initialData = await getReport({
      orgId: 1,
      startDate,
      endDate,
      metrics: defaultMetrics,
    });
  } catch (err) {
    initialError = err instanceof Error ? err.message : "Error al cargar los datos. Revisá la conexión a la base.";
  }

  return (
    <DashboardClient
      initialData={initialData}
      defaultMetrics={defaultMetrics}
      defaultOrgId={1}
      initialError={initialError}
    />
  );
}
