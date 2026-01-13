"use client";

import { useRouter } from "next/navigation";
import { Plus } from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { FrameworkBadge } from "@/components/data-display/framework-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/format";

// Mock data
const projects = [
  {
    id: "proj_abc123",
    name: "customer-portal",
    framework: { type: "nextjs" as const, category: "javascript" as const },
    status: "deployed" as const,
    url: "https://customer-portal.battery.app",
    deployedAt: new Date(Date.now() - 1000 * 60 * 30),
  },
  {
    id: "proj_def456",
    name: "analytics-dashboard",
    framework: { type: "react-vite" as const, category: "javascript" as const },
    status: "building" as const,
    url: null,
    deployedAt: new Date(Date.now() - 1000 * 60 * 5),
  },
  {
    id: "proj_ghi789",
    name: "data-pipeline-ui",
    framework: {
      type: "python-streamlit" as const,
      category: "python" as const,
    },
    status: "failed" as const,
    url: null,
    deployedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
  {
    id: "proj_jkl012",
    name: "internal-tools",
    framework: { type: "nextjs" as const, category: "javascript" as const },
    status: "deployed" as const,
    url: "https://internal-tools.battery.app",
    deployedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
  {
    id: "proj_mno345",
    name: "marketing-site",
    framework: { type: "static-html" as const, category: "static" as const },
    status: "deployed" as const,
    url: "https://marketing.battery.app",
    deployedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
  },
];

export default function ProjectsPage() {
  const router = useRouter();

  return (
    <>
      <PageHeader
        title="Projects"
        description="All deployed applications"
        actions={
          <Button size="sm">
            <Plus size={16} />
            New Project
          </Button>
        }
      />

      {/* Filters & Search */}
      <div className="mb-6 flex items-center gap-4">
        <div className="flex-1">
          <Input placeholder="Search projects..." className="max-w-sm" />
        </div>
      </div>

      {/* Projects Table */}
      <DataTable
        columns={[
          {
            key: "name",
            header: "Project",
            render: (row) => (
              <div>
                <div className="font-medium text-gray-900 dark:text-gray-100">
                  {row.name}
                </div>
                <div className="font-mono text-xs text-gray-500">{row.id}</div>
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
                  onClick={(e) => e.stopPropagation()}
                >
                  {new URL(row.url).hostname}
                </a>
              ) : (
                <span className="text-gray-400">-</span>
              ),
          },
          {
            key: "deployedAt",
            header: "Last Deploy",
            mono: true,
            render: (row) => formatRelativeTime(row.deployedAt),
          },
        ]}
        data={projects}
        getRowKey={(row) => row.id}
        onRowClick={(row) => router.push(`/projects/${row.id}`)}
      />
    </>
  );
}
