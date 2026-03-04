"use client";

import { useEffect, useState } from "react";
import {
  useQueryState,
  useQueryStates,
  parseAsArrayOf,
  parseAsString,
} from "nuqs";
import { MetricType, t } from "@/lib/core/reporting.schema";
import { DateRangePicker } from "./date-range-picker";
import { MetricSelector } from "./metric-selector";
import { SummaryCards } from "./summary-cards";
import { ChartsView } from "./charts-view";
import { DateRange } from "react-day-picker";
import { format, subDays } from "date-fns";
import { Button } from "@/components/ui/button";
import { Globe } from "lucide-react";

interface DashboardClientProps {
  initialData: { totals: Record<string, number>; daily: any[] };
  orgId: number;
}

export function DashboardClient({ initialData, orgId }: DashboardClientProps) {
  const [data, setData] = useState<{
    totals: Record<string, number>;
    daily: any[];
  }>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dateRange, setDateRange] = useQueryStates({
    start: parseAsString.withDefault(
      format(subDays(new Date(), 30), "yyyy-MM-dd"),
    ),
    end: parseAsString.withDefault(format(new Date(), "yyyy-MM-dd")),
  });

  const [lang, setLang] = useQueryState<"es" | "en">(
    "lang",
    parseAsString.withDefault("es") as any,
  );

  const [localDateRange, setLocalDateRange] = useState<DateRange | undefined>({
    from: new Date(dateRange.start),
    to: new Date(dateRange.end),
  });

  useEffect(() => {
    setLocalDateRange({
      from: new Date(dateRange.start),
      to: new Date(dateRange.end),
    });
  }, [dateRange.start, dateRange.end]);

  const [metrics, setMetrics] = useQueryState<string[]>(
    "metrics",
    parseAsArrayOf(parseAsString).withDefault([
      "revenue",
      "meta_spend",
      "profit",
    ]),
  );

  const typedMetrics = metrics as MetricType[];

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const metricsQ = metrics.join(",");
        const res = await fetch(
          `/api/reporting?orgId=${orgId}&startDate=${dateRange.start}&endDate=${dateRange.end}&metrics=${metricsQ}`,
        );
        if (!res.ok) {
          throw new Error("Failed to fetch data");
        }
        const json = await res.json();
        if (active) {
          setData(json);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Error");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [dateRange.start, dateRange.end, metrics, orgId]);

  const handleDateRangeChange = (range: DateRange | undefined) => {
    setLocalDateRange(range);
    if (range?.from && range?.to) {
      setDateRange({
        start: format(range.from, "yyyy-MM-dd"),
        end: format(range.to, "yyyy-MM-dd"),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {t("title", lang)}
          </h2>
          <p className="text-muted-foreground">{t("subtitle", lang)}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setLang(lang === "es" ? "en" : "es")}
            title="Cambiar idioma / Change language"
          >
            <Globe className="h-4 w-4" />
            <span className="sr-only">Toggle language</span>
          </Button>
          <DateRangePicker
            value={localDateRange}
            onChange={handleDateRangeChange}
            lang={lang}
          />
          <MetricSelector
            value={typedMetrics}
            onChange={(m) => setMetrics(m as string[])}
            lang={lang}
          />
        </div>
      </div>

      {loading && (
        <div className="text-sm text-yellow-500">{t("updating", lang)}</div>
      )}
      {error && <div className="text-sm text-destructive">{error}</div>}

      <SummaryCards
        totals={data?.totals || {}}
        metrics={typedMetrics}
        lang={lang}
      />
      <ChartsView
        daily={data?.daily || []}
        metrics={typedMetrics}
        lang={lang}
      />
    </div>
  );
}
