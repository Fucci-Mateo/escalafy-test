import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricType, translateMetric } from "@/lib/core/reporting.schema";

interface SummaryCardsProps {
  totals: Record<string, number>;
  metrics: MetricType[];
  lang: "es" | "en";
}

export function SummaryCards({ totals, metrics, lang }: SummaryCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 pt-6">
      {metrics.map((metric) => (
        <Card key={metric}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium uppercase text-muted-foreground">
              {translateMetric(metric, lang)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(totals[metric] || 0).toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
