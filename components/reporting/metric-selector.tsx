"use client";

import * as React from "react";
import {
  MetricType,
  MetricsEnum,
  translateMetric,
  t,
} from "@/lib/core/reporting.schema";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface MetricSelectorProps {
  value: MetricType[];
  onChange: (metrics: MetricType[]) => void;
  lang: "es" | "en";
}

const AVAILABLE_METRICS = MetricsEnum.options;

export function MetricSelector({ value, onChange, lang }: MetricSelectorProps) {
  const toggleMetric = (metric: MetricType) => {
    if (value.includes(metric)) {
      onChange(value.filter((m) => m !== metric));
    } else {
      onChange([...value, metric]);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-[200px] justify-start">
          {t("metrics", lang)} ({value.length})
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[250px] p-4">
        <div className="space-y-2">
          <h4 className="font-medium text-sm">{t("selectMetrics", lang)}</h4>
          <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
            {AVAILABLE_METRICS.map((metric) => (
              <label
                key={metric}
                className="flex items-center space-x-2 text-sm cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={value.includes(metric)}
                  onChange={() => toggleMetric(metric)}
                  className="rounded border-gray-300 w-4 h-4 cursor-pointer"
                />
                <span>{translateMetric(metric, lang)}</span>
              </label>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
