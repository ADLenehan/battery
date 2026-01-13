"use client";

import { ArrowClockwise } from "@phosphor-icons/react";
import { ActivitySummary } from "./activity-summary";
import { RequestList } from "./request-list";
import { useActivity } from "@/lib/hooks/use-activity";
import { cn } from "@/lib/utils";

interface ActivityPanelProps {
  projectId: string;
}

export function ActivityPanel({ projectId }: ActivityPanelProps) {
  const { data, isLoading, error, refetch } = useActivity(projectId);

  if (isLoading && !data) {
    return <ActivityPanelSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
        Failed to load activity: {error.message}
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Activity
        </h3>
        <button
          type="button"
          onClick={() => refetch()}
          className={cn(
            "flex items-center gap-1.5 rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200",
            isLoading && "animate-spin"
          )}
          disabled={isLoading}
        >
          <ArrowClockwise size={14} className={cn(isLoading && "animate-spin")} />
          {isLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <ActivitySummary summary={data.summary} isLive={data.isLive} />

      <div>
        <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          Recent Requests
        </h4>
        <RequestList requests={data.requests} />
      </div>
    </div>
  );
}

function ActivityPanelSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-5 w-16 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      <div className="h-20 animate-pulse rounded border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800" />
      <div className="h-5 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      <div className="h-64 animate-pulse rounded border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800" />
    </div>
  );
}
