import { DashboardClient } from "@/components/reporting/dashboard-client";
import { fetchReportingData } from "@/lib/core/reporting.service";
import { format, subDays } from "date-fns";
import { Suspense } from "react";

export default async function Page() {
  const orgId = 1;
  const startDate = format(subDays(new Date(), 30), "yyyy-MM-dd");
  const endDate = format(new Date(), "yyyy-MM-dd");

  const defaultMetrics = ["revenue", "meta_spend", "profit"];

  let serverData: { totals: Record<string, number>; daily: any[] } = {
    totals: {},
    daily: [],
  };
  try {
    serverData = await fetchReportingData({
      orgId,
      startDate,
      endDate,
      metrics: defaultMetrics,
    });
  } catch (e) {
    console.error("FCP Error fetching data:", e);
  }

  return (
    <main className="container mx-auto p-4 md:p-8">
      <Suspense
        fallback={
          <div className="p-8">Cargando el núcleo del Dashboard...</div>
        }
      >
        <DashboardClient initialData={serverData} orgId={orgId} />
      </Suspense>
    </main>
  );
}
