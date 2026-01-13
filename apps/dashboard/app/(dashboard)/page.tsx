"use client";

import Link from "next/link";
import { Folder, Rocket, Key, TrendUp } from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/data-display/stat-card";
import { DataTable } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { FrameworkBadge } from "@/components/data-display/framework-badge";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/format";

// Mock data for demonstration
const recentDeployments = [
  {
    id: "deploy_abc123",
    project: "customer-portal",
    framework: { type: "nextjs" as const, category: "javascript" as const },
    status: "deployed" as const,
    url: "https://customer-portal.battery.app",
    deployedAt: new Date(Date.now() - 1000 * 60 * 30), // 30 min ago
  },
  {
    id: "deploy_def456",
    project: "analytics-dashboard",
    framework: { type: "react-vite" as const, category: "javascript" as const },
    status: "building" as const,
    url: null,
    deployedAt: new Date(Date.now() - 1000 * 60 * 5), // 5 min ago
  },
  {
    id: "deploy_ghi789",
    project: "data-pipeline-ui",
    framework: {
      type: "python-streamlit" as const,
      category: "python" as const,
    },
    status: "failed" as const,
    url: null,
    deployedAt: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
  },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="Your deployment platform at a glance"
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Active Projects"
          value={12}
          icon={Folder}
          href="/projects"
        />
        <StatCard label="Deployments" value={47} icon={Rocket} />
        <StatCard label="Credentials" value={23} icon={Key} href="/credentials" />
        <StatCard
          label="This Week"
          value={8}
          icon={TrendUp}
          trend={{ value: 15, direction: "up" }}
        />
      </div>

      {/* Recent Deployments */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Recent Deployments
          </h2>
          <Link
            href="/projects"
            className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
          >
            View all
          </Link>
        </div>
        <div className="mt-4">
          <DataTable
            columns={[
              {
                key: "project",
                header: "Project",
                render: (row) => (
                  <div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {row.project}
                    </div>
                    <div className="font-mono text-xs text-gray-500">
                      {row.id}
                    </div>
                  </div>
                ),
              },
              {
                key: "framework",
                header: "Framework",
                render: (row) => (
                  <FrameworkBadge
                    type={row.framework.type}
                    category={row.framework.category}
                  />
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
              {
                key: "url",
                header: "URL",
                mono: true,
                render: (row) =>
                  row.url ? (
                    <a
                      href={row.url}
                      className="text-blue-600 hover:underline dark:text-blue-400"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {new URL(row.url).hostname}
                    </a>
                  ) : (
                    <span className="text-gray-400">-</span>
                  ),
              },
              {
                key: "deployedAt",
                header: "Deployed",
                mono: true,
                render: (row) => formatRelativeTime(row.deployedAt),
              },
            ]}
            data={recentDeployments}
            getRowKey={(row) => row.id}
          />
        </div>
      </section>

      {/* Security Overview */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Security Overview
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Credential Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Active credentials
                  </span>
                  <span className="font-mono text-sm font-medium text-gray-900 dark:text-gray-100">
                    18
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Pending rotation
                  </span>
                  <span className="font-mono text-sm font-medium text-yellow-600">
                    3
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Revoked
                  </span>
                  <span className="font-mono text-sm font-medium text-gray-500">
                    2
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Vulnerabilities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Critical
                  </span>
                  <span className="font-mono text-sm font-medium text-red-600">
                    0
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    High
                  </span>
                  <span className="font-mono text-sm font-medium text-red-600">
                    2
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    Medium
                  </span>
                  <span className="font-mono text-sm font-medium text-yellow-600">
                    5
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  );
}
