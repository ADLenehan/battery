"use client";

import { useState } from "react";
import { CaretDown, CaretRight, WarningCircle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { RuntimeLogEntry } from "@/lib/types/activity";

interface RequestRowProps {
  request: RuntimeLogEntry;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function getStatusColor(statusCode: number): string {
  if (statusCode >= 500) return "text-red-600 dark:text-red-400";
  if (statusCode >= 400) return "text-yellow-600 dark:text-yellow-400";
  if (statusCode >= 300) return "text-blue-600 dark:text-blue-400"; // Redirects
  if (statusCode >= 200) return "text-green-600 dark:text-green-400";
  return "text-gray-500 dark:text-gray-400"; // 0 or 1xx
}

function getMethodColor(method: string): string {
  switch (method) {
    case "GET":
      return "text-blue-600 dark:text-blue-400";
    case "POST":
      return "text-green-600 dark:text-green-400";
    case "PUT":
    case "PATCH":
      return "text-yellow-600 dark:text-yellow-400";
    case "DELETE":
      return "text-red-600 dark:text-red-400";
    default:
      return "text-gray-600 dark:text-gray-400";
  }
}

export function RequestRow({ request }: RequestRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasError = request.level === "error" || request.statusCode >= 400;
  const hasMessage = Boolean(request.message);

  return (
    <div
      className={cn(
        "border-b border-gray-100 dark:border-gray-800",
        hasError && "bg-red-50/50 dark:bg-red-900/10"
      )}
    >
      <button
        type="button"
        onClick={() => hasMessage && setIsExpanded(!isExpanded)}
        disabled={!hasMessage}
        className={cn(
          "flex w-full items-center gap-4 px-4 py-2 text-left text-sm",
          hasMessage && "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
        )}
      >
        {/* Expand icon - only shown if there's a message */}
        <span className="w-4 text-gray-400">
          {hasMessage &&
            (isExpanded ? <CaretDown size={14} /> : <CaretRight size={14} />)}
        </span>

        {/* Timestamp */}
        <span className="w-20 font-mono text-xs text-gray-500 dark:text-gray-400">
          {formatTime(request.timestamp)}
        </span>

        {/* Method */}
        <span className={cn("w-12 font-mono text-xs font-medium", getMethodColor(request.method))}>
          {request.method}
        </span>

        {/* Path */}
        <span className="flex-1 truncate font-mono text-xs text-gray-700 dark:text-gray-300">
          {request.path}
        </span>

        {/* Status code */}
        <span className={cn("w-10 font-mono text-xs font-medium", getStatusColor(request.statusCode))}>
          {request.statusCode > 0 ? request.statusCode : "—"}
        </span>

        {/* Duration */}
        <span className="w-16 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
          {request.duration > 0 ? `${request.duration}ms` : "—"}
        </span>

        {/* Error indicator */}
        {hasError && (
          <WarningCircle
            size={16}
            weight="fill"
            className="text-red-500 dark:text-red-400"
          />
        )}
      </button>

      {/* Expanded error message */}
      {isExpanded && hasMessage && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-800/50">
          <pre className="font-mono text-xs text-red-600 dark:text-red-400 whitespace-pre-wrap">
            {request.message}
          </pre>
        </div>
      )}
    </div>
  );
}
