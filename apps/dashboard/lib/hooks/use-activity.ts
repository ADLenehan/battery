"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { ActivityData } from "@/lib/types/activity";

interface UseActivityOptions {
  pollInterval?: number;
  enabled?: boolean;
}

interface UseActivityResult {
  data: ActivityData | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

const DEFAULT_POLL_INTERVAL = 5000; // 5 seconds
const MAX_BACKOFF = 60000; // 1 minute max between retries

/**
 * Hook for fetching and polling activity data for a project
 */
export function useActivity(
  projectId: string,
  options: UseActivityOptions = {}
): UseActivityResult {
  const { pollInterval = DEFAULT_POLL_INTERVAL, enabled = true } = options;

  const [data, setData] = useState<ActivityData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const consecutiveErrors = useRef(0);

  const fetchActivity = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`/api/projects/${projectId}/activity`);

      if (!response.ok) {
        throw new Error(`Failed to fetch activity: ${response.statusText}`);
      }

      const activityData = (await response.json()) as ActivityData;

      // Parse date strings back to Date objects
      setData({
        ...activityData,
        summary: {
          ...activityData.summary,
          lastRequestAt: activityData.summary.lastRequestAt
            ? new Date(activityData.summary.lastRequestAt)
            : null,
        },
        requests: activityData.requests.map((r) => ({
          ...r,
          timestamp: new Date(r.timestamp),
        })),
      });
      setError(null);
      consecutiveErrors.current = 0; // Reset backoff on success
    } catch (err) {
      consecutiveErrors.current += 1;
      setError(err instanceof Error ? err : new Error("Unknown error"));
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  // Initial fetch
  useEffect(() => {
    if (!enabled) return;
    fetchActivity();
  }, [enabled, fetchActivity]);

  // Polling with exponential backoff on errors
  useEffect(() => {
    if (!enabled || pollInterval <= 0) return;

    let timeoutId: ReturnType<typeof setTimeout>;

    const scheduleNext = () => {
      // Exponential backoff: pollInterval * 2^errors, capped at MAX_BACKOFF
      const backoffMultiplier = Math.pow(2, consecutiveErrors.current);
      const nextInterval = Math.min(pollInterval * backoffMultiplier, MAX_BACKOFF);

      timeoutId = setTimeout(() => {
        fetchActivity().then(scheduleNext);
      }, nextInterval);
    };

    scheduleNext();

    return () => clearTimeout(timeoutId);
  }, [enabled, pollInterval, fetchActivity]);

  // Pause polling when tab is not visible
  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchActivity();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [enabled, fetchActivity]);

  return {
    data,
    isLoading,
    error,
    refetch: fetchActivity,
  };
}
