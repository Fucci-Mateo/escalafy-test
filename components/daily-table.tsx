"use client";

import type { Metric, DailyRow } from "@/lib/reporting";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DailyTableProps {
  daily: DailyRow[];
  selectedMetrics: Metric[];
  totals: Record<string, number>;
  formatMetric: (metric: Metric, value: number) => string;
  metricLabel: (metric: Metric) => string;
  loading?: boolean;
}

export function DailyTable({
  daily,
  selectedMetrics,
  totals,
  formatMetric,
  metricLabel,
  loading = false,
}: DailyTableProps) {
  return (
    <Card
      className={`transition-opacity duration-200 ${
        loading ? "opacity-50 pointer-events-none" : "opacity-100"
      }`}
    >
      <CardHeader className="flex flex-row items-center gap-3">
        <CardTitle>Desglose diario</CardTitle>
        <span className="text-xs text-muted-foreground bg-muted rounded-full px-2.5 py-1">
          {daily.length} días
        </span>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              {selectedMetrics.map((m) => (
                <TableHead key={m} className="text-right">
                  {metricLabel(m)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {daily.map((row) => (
              <TableRow key={row.date}>
                <TableCell className="font-medium">{row.date}</TableCell>
                {selectedMetrics.map((m) => {
                  const val = row[m] as number;
                  const isProfit = m === "profit";
                  const cellClassName =
                    isProfit && val < 0
                      ? "text-destructive text-right tabular-nums"
                      : "text-right tabular-nums";

                  return (
                    <TableCell key={m} className={cellClassName}>
                      {formatMetric(m, val)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-bold">Total</TableCell>
              {selectedMetrics.map((m) => {
                const val = totals[m] ?? 0;
                const isProfit = m === "profit";
                const cellClassName =
                  isProfit && val < 0
                    ? "text-destructive text-right font-bold tabular-nums"
                    : "text-right font-bold tabular-nums";

                return (
                  <TableCell key={m} className={cellClassName}>
                    {formatMetric(m, val)}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableFooter>
        </Table>
      </CardContent>
    </Card>
  );
}
