"use client";

import { Pulse, CheckCircle, Warning, XCircle } from "@phosphor-icons/react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ActivitySummary as ActivitySummaryType } from "@/lib/types/activity";

interface ActivitySummaryProps {
  summary: ActivitySummaryType;
  isLive?: boolean;
}

const statusConfig = {
  healthy: {
    icon: CheckCircle,
    label: "Your app is running",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-500",
  },
  degraded: {
    icon: Warning,
    label: "Your app has some errors",
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-500",
  },
  error: {
    icon: XCircle,
    label: "Your app is having issues",
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-500",
  },
  inactive: {
    icon: Pulse,
    label: "No activity yet",
    color: "text-gray-500 dark:text-gray-400",
    bgColor: "bg-gray-400",
  },
};

export function ActivitySummary({ summary, isLive = false }: ActivitySummaryProps) {
  const config = statusConfig[summary.status];
  const Icon = config.icon;

  const successRate =
    summary.totalRequests > 0
      ? Math.round((summary.successCount / summary.totalRequests) * 100)
      : 0;

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Icon size={24} weight="fill" className={config.color} />
            <div>
              <div className="flex items-center gap-2">
                <span className={cn("font-medium", config.color)}>{config.label}</span>
                {isLive && (
                  <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", config.bgColor)} />
                    Live
                  </span>
                )}
              </div>
              {summary.totalRequests > 0 && (
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  <span className="font-mono">{summary.totalRequests}</span> requests in the last hour
                </p>
              )}
            </div>
          </div>

          {summary.totalRequests > 0 && (
            <div className="text-right">
              <div className="flex items-center gap-4 text-sm">
                <span className="text-gray-600 dark:text-gray-300">
                  <span className="font-mono text-green-600 dark:text-green-400">
                    {summary.successCount}
                  </span>{" "}
                  succeeded
                </span>
                <span className="text-gray-400 dark:text-gray-500">·</span>
                <span className="text-gray-600 dark:text-gray-300">
                  <span
                    className={cn(
                      "font-mono",
                      summary.errorCount > 0
                        ? "text-red-600 dark:text-red-400"
                        : "text-gray-500 dark:text-gray-400"
                    )}
                  >
                    {summary.errorCount}
                  </span>{" "}
                  failed
                </span>
              </div>
              {/* Success rate bar */}
              <div className="mt-2 h-1.5 w-32 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <div
                  className={cn(
                    "h-full transition-all duration-500",
                    summary.status === "error"
                      ? "bg-red-500"
                      : summary.status === "degraded"
                        ? "bg-yellow-500"
                        : "bg-green-500"
                  )}
                  style={{ width: `${successRate}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {summary.status === "inactive" && (
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Your app is deployed and waiting for requests.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
