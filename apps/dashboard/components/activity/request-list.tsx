"use client";

import { Card } from "@/components/ui/card";
import { RequestRow } from "./request-row";
import type { RuntimeLogEntry } from "@/lib/types/activity";

interface RequestListProps {
  requests: RuntimeLogEntry[];
}

export function RequestList({ requests }: RequestListProps) {
  if (requests.length === 0) {
    return (
      <Card>
        <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
          No requests yet
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-gray-200 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-400">
        <span className="w-4" />
        <span className="w-20">Time</span>
        <span className="w-12">Method</span>
        <span className="flex-1">Path</span>
        <span className="w-10">Status</span>
        <span className="w-16 text-right">Duration</span>
        <span className="w-4" />
      </div>

      {/* Request rows */}
      <div className="max-h-96 overflow-y-auto">
        {requests.map((request) => (
          <RequestRow key={request.id} request={request} />
        ))}
      </div>
    </Card>
  );
}
