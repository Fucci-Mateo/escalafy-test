"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { MetricCard } from "@/components/metric-card";
import { MetricSelector } from "@/components/metric-selector";
import { DailyTable } from "@/components/daily-table";
import { METRIC_LABELS, formatValue } from "@/lib/format";
import { type Metric, type ReportingResult } from "@/lib/reporting";

interface DashboardProps {
  initialData: ReportingResult;
  initialStartDate: string;
  initialEndDate: string;
  initialMetrics: Metric[];
}

export function Dashboard({
  initialData,
  initialStartDate,
  initialEndDate,
  initialMetrics,
}: DashboardProps) {
  const [data, setData] = useState<ReportingResult>(initialData);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [metrics, setMetrics] = useState<Metric[]>(initialMetrics);
  const [isLoading, setIsLoading] = useState(false);
  const [hideEmptyDays, setHideEmptyDays] = useState(false);

  function toggleMetric(metric: Metric) {
    setMetrics((prev) =>
      prev.includes(metric)
        ? prev.filter((m) => m !== metric)
        : [...prev, metric],
    );
  }

  // Si todos los hijos están activos los desactiva; si no, activa todos
  function toggleGroup(groupMetrics: Metric[]) {
    const allSelected = groupMetrics.every((m) => metrics.includes(m));
    if (allSelected) {
      setMetrics((prev) => prev.filter((m) => !groupMetrics.includes(m)));
    } else {
      setMetrics((prev) => [...new Set([...prev, ...groupMetrics])]);
    }
  }

  async function handleApply() {
    if (metrics.length === 0) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        orgId: "1",
        startDate,
        endDate,
        metrics: metrics.join(","),
      });
      const res = await fetch(`/api/reporting?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }
      const newData: ReportingResult = await res.json();
      setData(newData);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Controls */}
      <div className="rounded-lg border bg-card p-4 space-y-4">
        <div className="flex flex-wrap gap-6 items-end">
          <div className="space-y-1">
            <Label htmlFor="startDate">Start date</Label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
              className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="endDate">End date</Label>
            <input
              id="endDate"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                if (e.target.value < startDate) setStartDate(e.target.value);
              }}
              className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
            />
          </div>
          <Button
            onClick={handleApply}
            disabled={isLoading || metrics.length === 0}
          >
            {isLoading ? "Loading…" : "Apply"}
          </Button>
        </div>

        <MetricSelector
          metrics={metrics}
          onToggle={toggleMetric}
          onToggleGroup={toggleGroup}
        />
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {metrics.map((metric) => (
          <MetricCard
            key={metric}
            label={METRIC_LABELS[metric] ?? metric}
            value={formatValue(metric, data.totals[metric] ?? 0)}
          />
        ))}
      </div>

      {/* Daily breakdown */}
      {metrics.length > 0 && (
        <>
          <div className="flex items-center gap-2">
            <Checkbox
              id="hideEmptyDays"
              checked={hideEmptyDays}
              onCheckedChange={(v) => setHideEmptyDays(!!v)}
            />
            <Label htmlFor="hideEmptyDays" className="text-xs cursor-pointer">
              Hide days without activity
            </Label>
          </div>
          <DailyTable
            metrics={metrics}
            rows={
              hideEmptyDays
                ? data.daily.filter((row) =>
                    metrics.some((m) => (row[m] as number) !== 0),
                  )
                : data.daily
            }
          />
        </>
      )}
    </div>
  );
}
