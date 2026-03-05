import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { METRIC_LABELS, formatValue } from "@/lib/format";
import type { Metric } from "@/lib/reporting";

interface DailyTableProps {
  metrics: Metric[];
  rows: Array<{ date: string; [key: string]: number | string }>;
}

export function DailyTable({ metrics, rows }: DailyTableProps) {
  return (
    <div className="rounded-lg border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-xs py-2">Date</TableHead>
            {metrics.map((metric) => (
              <TableHead
                key={metric}
                className="text-right whitespace-nowrap text-xs py-2"
              >
                {METRIC_LABELS[metric] ?? metric}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.date}>
              <TableCell className="tabular-nums text-sm py-1.5">
                {row.date}
              </TableCell>
              {metrics.map((metric) => (
                <TableCell
                  key={metric}
                  className="text-right tabular-nums text-sm py-1.5"
                >
                  {formatValue(metric, (row[metric] as number) ?? 0)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
