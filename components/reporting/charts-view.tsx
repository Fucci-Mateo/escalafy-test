"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { MetricType, translateMetric, t } from "@/lib/core/reporting.schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ChartsViewProps {
  daily: any[];
  metrics: MetricType[];
  lang: "es" | "en";
}

const COLORS = [
  "#2563eb",
  "#16a34a",
  "#eab308",
  "#dc2626",
  "#9333ea",
  "#0891b2",
  "#ea580c",
  "#4f46e5",
  "#c026d3",
  "#059669",
  "#d97706",
  "#b91c1c",
  "#4338ca",
];

export function ChartsView({ daily, metrics, lang }: ChartsViewProps) {
  if (!daily || daily.length === 0) {
    return (
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>{t("trendsAndBreakdown", lang)}</CardTitle>
        </CardHeader>
        <CardContent className="h-[350px] flex items-center justify-center text-muted-foreground">
          {t("noData", lang)}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 mt-6">
      {/* Gráfico Dinámico */}
      <Card>
        <CardHeader>
          <CardTitle>{t("trendsAnalysis", lang)}</CardTitle>
        </CardHeader>
        <CardContent className="pl-2">
          <div className="h-[400px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={daily}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e5e7eb"
                />
                <XAxis
                  dataKey="date"
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}`}
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e5e7eb",
                  }}
                  itemStyle={{ fontWeight: 500 }}
                />
                <Legend verticalAlign="top" height={36} />
                {metrics.map((metric, index) => (
                  <Line
                    key={metric}
                    type="monotone"
                    dataKey={metric}
                    name={translateMetric(metric, lang)}
                    stroke={COLORS[index % COLORS.length]}
                    strokeWidth={2}
                    activeDot={{ r: 6 }}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Desglose solicitada en INSTRUCTIONS.md */}
      <Card>
        <CardHeader>
          <CardTitle>{t("breakdownData", lang)}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border h-[400px] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="w-[150px]">{t("date", lang)}</TableHead>
                  {metrics.map((metric) => (
                    <TableHead key={metric} className="text-right capitalize">
                      {translateMetric(metric, lang)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {daily.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{row.date}</TableCell>
                    {metrics.map((metric) => (
                      <TableCell key={metric} className="text-right">
                        {Number(row[metric] || 0).toLocaleString(undefined, {
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
