import { initializeDatabase } from "@/lib/db";
import { getReporting } from "@/lib/reporting";
import DashboardClient from "./DashboardClient";

export default async function Home() {
  // Inicializar DB
  await initializeDatabase();

  // Datos iniciales por defecto
  const endDate = new Date().toISOString().split("T")[0];
  const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const initialData = await getReporting({
    orgId: 1,
    startDate,
    endDate,
    metrics: [
      "revenue",
      "meta_spend",
      "google_spend",
      "total_spend",
      "profit",
      "roas",
      "orders",
      "fees",
      "average_order_value",
      "meta_cpm",
      "google_cpm",
      "meta_impressions",
      "google_impressions",
    ],
  });

  return <DashboardClient initialData={initialData} />;
}
