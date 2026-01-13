/**
 * Types for deployment activity monitoring
 */

export interface RuntimeLogEntry {
  id: string;
  timestamp: Date;
  method: string;
  path: string;
  statusCode: number;
  duration: number;
  level: "info" | "warning" | "error";
  message?: string;
  source: "edge-function" | "serverless" | "edge-middleware" | "request";
}

export interface ActivitySummary {
  status: "healthy" | "degraded" | "error" | "inactive";
  totalRequests: number;
  successCount: number;
  errorCount: number;
  lastRequestAt: Date | null;
}

export interface ActivityData {
  summary: ActivitySummary;
  requests: RuntimeLogEntry[];
  isLive: boolean;
}

export type ActivityStatus = ActivitySummary["status"];
