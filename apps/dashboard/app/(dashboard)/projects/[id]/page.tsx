"use client";

import { ArrowSquareOut, Gear } from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/data-display/status-badge";
import { FrameworkBadge } from "@/components/data-display/framework-badge";
import { SeverityBadge } from "@/components/data-display/severity-badge";
import { DataTable } from "@/components/data-display/data-table";
import { ActivityPanel } from "@/components/activity";
import { formatRelativeTime } from "@/lib/format";

// Mock project data
const project = {
  id: "proj_abc123",
  name: "customer-portal",
  framework: { type: "nextjs" as const, category: "javascript" as const },
  status: "deployed" as const,
  url: "https://customer-portal.battery.app",
};

const deployments = [
  {
    id: "deploy_001",
    environment: "production" as const,
    status: "deployed" as const,
    url: "https://customer-portal.battery.app",
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
  },
  {
    id: "deploy_002",
    environment: "staging" as const,
    status: "deployed" as const,
    url: "https://staging-customer-portal.battery.app",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
  },
  {
    id: "deploy_003",
    environment: "production" as const,
    status: "failed" as const,
    url: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
];

const credentials = [
  {
    id: "cred_001",
    key: "DATABASE_URL",
    type: "database-url",
    severity: "critical" as const,
    status: "active" as const,
  },
  {
    id: "cred_002",
    key: "STRIPE_SECRET_KEY",
    type: "api-key",
    severity: "high" as const,
    status: "active" as const,
  },
  {
    id: "cred_003",
    key: "JWT_SECRET",
    type: "jwt",
    severity: "high" as const,
    status: "active" as const,
  },
];

export default function ProjectDetailPage() {
  return (
    <>
      <PageHeader
        title={project.name}
        breadcrumbs={[
          { label: "Projects", href: "/projects" },
          { label: project.name },
        ]}
        actions={
          <div className="flex items-center gap-3">
            {project.url && (
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
              >
                <ArrowSquareOut size={16} />
                Open App
              </a>
            )}
            <Button variant="secondary" size="sm">
              <Gear size={16} />
              Settings
            </Button>
          </div>
        }
      />

      {/* Project Summary Card */}
      <Card className="mb-6">
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-6">
            <FrameworkBadge
              type={project.framework.type}
              category={project.framework.category}
            />
            <StatusBadge status={project.status} />
            {project.url && (
              <span className="font-mono text-sm text-gray-500">
                {project.url}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="font-mono">{credentials.length} credentials</span>
            <span className="font-mono">{deployments.length} deployments</span>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="activity">
        <TabsList>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="deployments">Deployments</TabsTrigger>
          <TabsTrigger value="credentials">Credentials</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="mt-6">
          <ActivityPanel projectId={project.id} />
        </TabsContent>

        <TabsContent value="deployments" className="mt-6">
          <DataTable
            columns={[
              {
                key: "id",
                header: "Deployment",
                mono: true,
                render: (row) => (
                  <span className="text-gray-900 dark:text-gray-100">
                    {row.id}
                  </span>
                ),
              },
              {
                key: "environment",
                header: "Environment",
                render: (row) => (
                  <span
                    className={
                      row.environment === "production"
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-600 dark:text-gray-400"
                    }
                  >
                    {row.environment}
                  </span>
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
                      {row.url}
                    </a>
                  ) : (
                    <span className="text-gray-400">-</span>
                  ),
              },
              {
                key: "createdAt",
                header: "Created",
                mono: true,
                render: (row) => formatRelativeTime(row.createdAt),
              },
            ]}
            data={deployments}
            getRowKey={(row) => row.id}
          />
        </TabsContent>

        <TabsContent value="credentials" className="mt-6">
          <DataTable
            columns={[
              {
                key: "key",
                header: "Key",
                mono: true,
                render: (row) => (
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {row.key}
                  </span>
                ),
              },
              {
                key: "type",
                header: "Type",
                render: (row) => (
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {row.type}
                  </span>
                ),
              },
              {
                key: "severity",
                header: "Severity",
                render: (row) => <SeverityBadge severity={row.severity} />,
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
            ]}
            data={credentials}
            getRowKey={(row) => row.id}
          />
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardContent className="py-8 text-center text-gray-500 dark:text-gray-400">
              Project settings coming soon...
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
