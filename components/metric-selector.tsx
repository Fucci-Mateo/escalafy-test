"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { METRIC_LABELS } from "@/lib/format";
import { type Metric } from "@/lib/reporting";

const METRIC_GROUPS: { id: string; label: string; metrics: Metric[] }[] = [
  {
    id: "meta",
    label: "Meta",
    metrics: ["meta_spend", "meta_impressions", "meta_cpm"],
  },
  {
    id: "google",
    label: "Google",
    metrics: ["google_spend", "google_impressions", "google_cpm"],
  },
  {
    id: "store",
    label: "Store",
    metrics: ["revenue", "orders", "fees", "average_order_value"],
  },
  {
    id: "derived",
    label: "Derived",
    metrics: ["total_spend", "profit", "roas"],
  },
];

function getGroupState(
  groupMetrics: Metric[],
  selected: Metric[],
): true | false | "indeterminate" {
  const count = groupMetrics.filter((m) => selected.includes(m)).length;
  if (count === 0) return false;
  if (count === groupMetrics.length) return true;
  return "indeterminate";
}

interface MetricSelectorProps {
  metrics: Metric[];
  onToggle: (metric: Metric) => void;
  onToggleGroup: (groupMetrics: Metric[]) => void;
}

export function MetricSelector({
  metrics,
  onToggle,
  onToggleGroup,
}: MetricSelectorProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Metrics</p>
      <div className="flex flex-wrap justify-between px-6">
        {METRIC_GROUPS.map((group) => (
          <div key={group.id} className="space-y-2 min-w-30">
            <div className="flex items-center gap-2">
              <Checkbox
                id={group.id}
                checked={getGroupState(group.metrics, metrics)}
                onCheckedChange={() => onToggleGroup(group.metrics)}
              />
              <Label
                htmlFor={group.id}
                className="text-xs font-semibold cursor-pointer"
              >
                {group.label}
              </Label>
            </div>
            <div className="pl-5 space-y-1.5">
              {group.metrics.map((metric) => (
                <div key={metric} className="flex items-center gap-2">
                  <Checkbox
                    id={metric}
                    checked={metrics.includes(metric)}
                    onCheckedChange={() => onToggle(metric)}
                  />
                  <Label
                    htmlFor={metric}
                    className="text-xs cursor-pointer font-normal"
                  >
                    {METRIC_LABELS[metric] ?? metric}
                  </Label>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
