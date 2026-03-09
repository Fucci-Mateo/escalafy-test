"use client";

import { Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface KpiCardProps {
  label: string;
  value: string;
  description?: string;
  loading?: boolean;
  valueClassName?: string;
}

export function KpiCard({
  label,
  value,
  description,
  loading = false,
  valueClassName = "text-foreground",
}: KpiCardProps) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </span>
          {description && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="size-3.5 text-muted-foreground/60 cursor-default shrink-0" />
                </TooltipTrigger>
                <TooltipContent className="max-w-[220px] text-center">
                  {description}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-8 w-24" />
        ) : (
          <p className={`text-2xl font-bold leading-none mt-2 ${valueClassName}`}>
            {value}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
