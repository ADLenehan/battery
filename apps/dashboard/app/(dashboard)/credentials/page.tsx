"use client";

import Link from "next/link";
import { Plus, Key, CheckCircle, Warning, Folder } from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/data-display/stat-card";
import { DataTable } from "@/components/data-display/data-table";
import { StatusBadge } from "@/components/data-display/status-badge";
import { SeverityBadge } from "@/components/data-display/severity-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Mock data
const credentials = [
  {
    id: "cred_001",
    key: "DATABASE_URL",
    type: "database-url",
    severity: "critical" as const,
    source: "env-file",
    projectId: "proj_abc123",
    projectName: "customer-portal",
    status: "active" as const,
  },
  {
    id: "cred_002",
    key: "STRIPE_SECRET_KEY",
    type: "api-key",
    severity: "high" as const,
    source: "env-file",
    projectId: "proj_abc123",
    projectName: "customer-portal",
    status: "active" as const,
  },
  {
    id: "cred_003",
    key: "JWT_SECRET",
    type: "jwt",
    severity: "high" as const,
    source: "hardcoded",
    projectId: "proj_def456",
    projectName: "analytics-dashboard",
    status: "active" as const,
  },
  {
    id: "cred_004",
    key: "AWS_ACCESS_KEY_ID",
    type: "aws-access-key",
    severity: "critical" as const,
    source: "config-file",
    projectId: "proj_ghi789",
    projectName: "data-pipeline-ui",
    status: "pending" as const,
  },
  {
    id: "cred_005",
    key: "OLD_API_KEY",
    type: "api-key",
    severity: "medium" as const,
    source: "env-file",
    projectId: "proj_abc123",
    projectName: "customer-portal",
    status: "revoked" as const,
  },
];

const stats = {
  total: credentials.length,
  active: credentials.filter((c) => c.status === "active").length,
  critical: credentials.filter((c) => c.severity === "critical").length,
  projects: new Set(credentials.map((c) => c.projectId)).size,
};

export default function CredentialsPage() {
  return (
    <>
      <PageHeader
        title="Credentials Vault"
        description="Securely stored secrets across all projects"
        actions={
          <Button size="sm">
            <Plus size={16} />
            Add Credential
          </Button>
        }
      />

      {/* Summary Stats */}
      <div className="mb-6 grid grid-cols-4 gap-4">
        <StatCard label="Total Credentials" value={stats.total} icon={Key} />
        <StatCard label="Active" value={stats.active} icon={CheckCircle} />
        <StatCard
          label="Critical Severity"
          value={stats.critical}
          icon={Warning}
        />
        <StatCard label="Projects Using" value={stats.projects} icon={Folder} />
      </div>

      {/* Filters */}
      <div className="mb-6">
        <Input placeholder="Search credentials..." className="max-w-sm" />
      </div>

      {/* Credentials Table */}
      <DataTable
        columns={[
          {
            key: "key",
            header: "Key",
            mono: true,
            render: (row) => (
              <div className="flex items-center gap-2">
                <Key
                  size={16}
                  className="text-gray-400 dark:text-gray-500"
                />
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {row.key}
                </span>
              </div>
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
            key: "source",
            header: "Source",
            render: (row) => (
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {row.source}
              </span>
            ),
          },
          {
            key: "project",
            header: "Project",
            render: (row) => (
              <Link
                href={`/projects/${row.projectId}`}
                className="text-blue-600 hover:underline dark:text-blue-400"
              >
                {row.projectName}
              </Link>
            ),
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
    </>
  );
}
