/**
 * Vercel runtime logs API client
 * Fetches activity data from Vercel deployments
 */

import type { RuntimeLogEntry, ActivitySummary, ActivityData } from "../types/activity";

const VERCEL_API_BASE = "https://api.vercel.com";

interface VercelRuntimeLog {
  rowId: string;
  timestampInMs: number;
  level: "error" | "warning" | "info";
  message: string;
  source: "delimiter" | "edge-function" | "serverless" | "edge-middleware" | "request";
  domain?: string;
  requestMethod?: string;
  requestPath?: string;
  responseStatusCode?: number;
  messageTruncated?: boolean;
}

interface FetchLogsOptions {
  token: string;
  teamId?: string;
  projectId: string;
  deploymentId: string;
  limit?: number;
}

/**
 * Fetch runtime logs from Vercel API
 */
export async function fetchRuntimeLogs(options: FetchLogsOptions): Promise<RuntimeLogEntry[]> {
  const { token, teamId, projectId, deploymentId, limit = 50 } = options;

  const url = new URL(`/v1/projects/${projectId}/deployments/${deploymentId}/runtime-logs`, VERCEL_API_BASE);
  if (teamId) {
    url.searchParams.set("teamId", teamId);
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch logs: ${response.statusText}`);
  }

  // Vercel returns NDJSON stream - parse line by line
  const text = await response.text();
  const logs: RuntimeLogEntry[] = [];

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;

    try {
      const log = JSON.parse(line) as VercelRuntimeLog;

      // Skip delimiter logs (used for streaming boundaries)
      if (log.source === "delimiter") continue;

      logs.push({
        id: log.rowId,
        timestamp: new Date(log.timestampInMs),
        method: log.requestMethod || "GET",
        path: log.requestPath || "/",
        statusCode: log.responseStatusCode || 0,
        duration: 0, // Duration not provided directly, would need to compute from paired logs
        level: log.level,
        message: log.message,
        source: log.source,
      });

      if (logs.length >= limit) break;
    } catch {
      // Skip malformed lines
    }
  }

  return logs;
}

/**
 * Compute activity summary from log entries
 */
export function computeActivitySummary(logs: RuntimeLogEntry[]): ActivitySummary {
  if (logs.length === 0) {
    return {
      status: "inactive",
      totalRequests: 0,
      successCount: 0,
      errorCount: 0,
      lastRequestAt: null,
    };
  }

  const successCount = logs.filter((l) => l.statusCode >= 200 && l.statusCode < 400).length;
  const errorCount = logs.filter((l) => l.statusCode >= 400 || l.level === "error").length;
  const totalRequests = logs.length;

  // Determine status based on error rate
  let status: ActivitySummary["status"] = "healthy";
  if (errorCount > 0) {
    const errorRate = errorCount / totalRequests;
    if (errorRate > 0.5) {
      status = "error";
    } else if (errorRate > 0.1) {
      status = "degraded";
    }
  }

  // Sort by timestamp descending to find most recent
  const sorted = [...logs].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  return {
    status,
    totalRequests,
    successCount,
    errorCount,
    lastRequestAt: sorted[0]?.timestamp || null,
  };
}

/**
 * Fetch complete activity data for a deployment
 */
export async function fetchActivityData(options: FetchLogsOptions): Promise<ActivityData> {
  const logs = await fetchRuntimeLogs(options);
  const summary = computeActivitySummary(logs);

  return {
    summary,
    requests: logs,
    isLive: true,
  };
}
