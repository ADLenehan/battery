import { NextResponse } from "next/server";
import type { ActivityData, RuntimeLogEntry, ActivitySummary } from "@/lib/types/activity";

/**
 * GET /api/projects/[id]/activity
 *
 * Fetches live activity data for a project's deployment.
 * In production, this would call the Vercel runtime logs API.
 * For now, returns mock data to demonstrate the UI.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<ActivityData>> {
  const { id: projectId } = await params;

  // TODO: In production, fetch from Vercel API:
  // 1. Get project's latest deployment ID from database
  // 2. Fetch runtime logs from Vercel
  // 3. Return formatted activity data
  //
  // const deployment = await getLatestDeployment(projectId);
  // const activity = await fetchActivityData({
  //   token: process.env.VERCEL_TOKEN!,
  //   teamId: process.env.VERCEL_TEAM_ID,
  //   projectId: deployment.vercelProjectId,
  //   deploymentId: deployment.vercelDeploymentId,
  // });

  // Mock data for UI development
  const mockRequests: RuntimeLogEntry[] = generateMockRequests(projectId);
  const summary = computeMockSummary(mockRequests);

  return NextResponse.json({
    summary,
    requests: mockRequests,
    isLive: true,
  });
}

function generateMockRequests(projectId: string): RuntimeLogEntry[] {
  const now = Date.now();
  const paths = ["/", "/api/data", "/api/submit", "/dashboard", "/api/users"];
  const methods = ["GET", "POST", "GET", "GET", "GET"];

  return Array.from({ length: 15 }, (_, i) => {
    const isError = i === 4 || i === 11;
    const path = paths[i % paths.length];
    const method = methods[i % methods.length];

    return {
      id: `log_${projectId}_${i}`,
      timestamp: new Date(now - i * 45000), // ~45 seconds apart
      method,
      path,
      statusCode: isError ? 500 : 200,
      duration: Math.floor(Math.random() * 800) + 50,
      level: isError ? ("error" as const) : ("info" as const),
      message: isError ? "TypeError: Cannot read property 'email' of undefined" : undefined,
      source: path.startsWith("/api") ? ("serverless" as const) : ("edge-function" as const),
    };
  });
}

function computeMockSummary(requests: RuntimeLogEntry[]): ActivitySummary {
  const successCount = requests.filter((r) => r.statusCode >= 200 && r.statusCode < 400).length;
  const errorCount = requests.filter((r) => r.statusCode >= 400 || r.level === "error").length;
  const errorRate = errorCount / requests.length;

  let status: ActivitySummary["status"] = "healthy";
  if (errorRate > 0.5) status = "error";
  else if (errorRate > 0.1) status = "degraded";

  return {
    status,
    totalRequests: requests.length,
    successCount,
    errorCount,
    lastRequestAt: requests[0]?.timestamp || null,
  };
}
