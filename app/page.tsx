import { Suspense } from "react";
import { getReport, type Metric } from "@/lib/reporting";
import { prisma } from "@/lib/prisma";
import { ReportDashboard } from "@/components/report-dashboard";

const DEFAULT_METRICS: Metric[] = [
  "revenue",
  "meta_spend",
  "google_spend",
  "profit",
  "orders",
];

const VALID_METRICS = new Set<Metric>([
  "revenue",
  "orders",
  "fees",
  "meta_spend",
  "meta_impressions",
  "google_spend",
  "google_impressions",
  "profit",
  "meta_cpm",
  "google_cpm",
  "average_order_value",
  "roas",
]);

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

interface PageProps {
  searchParams: Promise<{
    orgId?: string;
    startDate?: string;
    endDate?: string;
    metrics?: string | string[];
    metricsCleared?: string;
  }>;
}

export default async function Home({ searchParams }: PageProps) {
  const params = await searchParams;

  const today = new Date();

  const defaultEnd = new Date(today);
  defaultEnd.setDate(defaultEnd.getDate() - 1);

  const defaultStart = new Date(today);
  defaultStart.setDate(defaultStart.getDate() - 30);

  const orgs = await prisma.organization.findMany({
    select: { id: true, name: true },
    orderBy: { id: "asc" },
  });
  const defaultOrgId = orgs[0]?.id ?? 1;
  const orgId = params.orgId ? Number(params.orgId) : defaultOrgId;
  const validOrgId = orgs.some((o) => o.id === orgId) ? orgId : defaultOrgId;

  const startDate = params.startDate ?? toDateStr(defaultStart);
  const endDate = params.endDate ?? toDateStr(defaultEnd);
  const metricsCleared = params.metricsCleared === "1";
  const rawMetrics = params.metrics;
  const metrics = metricsCleared
    ? []
    : rawMetrics !== undefined
    ? (
        (Array.isArray(rawMetrics) ? rawMetrics : [rawMetrics]).filter((m) =>
          VALID_METRICS.has(m as Metric)
        ) as Metric[]
      )
    : DEFAULT_METRICS;

  const fetchMetrics = metrics.length > 0 ? metrics : DEFAULT_METRICS;
  const report = await getReport({ orgId: validOrgId, startDate, endDate, metrics: fetchMetrics });

  return (
    <Suspense>
      <ReportDashboard
        orgs={orgs}
        initialOrgId={validOrgId}
        initialReport={report}
        initialStartDate={startDate}
        initialEndDate={endDate}
        initialMetrics={metrics}
      />
    </Suspense>
  );
}
