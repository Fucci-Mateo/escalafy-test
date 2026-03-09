import type { Metric, ReportingResult } from "@/lib/reporting";

export async function fetchReport(
  orgId: number,
  startDate: string,
  endDate: string,
  metrics: Metric[]
): Promise<ReportingResult> {
  const params = new URLSearchParams({
    orgId: String(orgId),
    startDate,
    endDate,
    metrics: metrics.join(","),
  });
  const res = await fetch(`/api/reporting?${params}`);
  if (!res.ok) throw new Error("Bad response");
  return res.json();
}
