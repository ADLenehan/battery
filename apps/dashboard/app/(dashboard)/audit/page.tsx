"use client";

import { Rocket, Key, User, Gear } from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/page-header";
import { Input } from "@/components/ui/input";
import { formatRelativeTime } from "@/lib/format";

// Mock data
const events = [
  {
    id: "evt_001",
    type: "deployment" as const,
    user: "John Doe",
    action: "deployed",
    resource: "customer-portal",
    details: "Production deployment successful",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
  },
  {
    id: "evt_002",
    type: "credential" as const,
    user: "Jane Smith",
    action: "rotated",
    resource: "STRIPE_SECRET_KEY",
    details: "Credential rotated for security compliance",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
  {
    id: "evt_003",
    type: "access" as const,
    user: "John Doe",
    action: "logged in",
    resource: "dashboard",
    details: "SSO authentication via Okta",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
  },
  {
    id: "evt_004",
    type: "settings" as const,
    user: "Admin",
    action: "updated",
    resource: "organization settings",
    details: "Enabled SSO enforcement",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
  },
  {
    id: "evt_005",
    type: "deployment" as const,
    user: "Jane Smith",
    action: "rolled back",
    resource: "analytics-dashboard",
    details: "Rolled back to previous version",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48),
  },
];

const eventIcons = {
  deployment: Rocket,
  credential: Key,
  access: User,
  settings: Gear,
};

export default function AuditLogPage() {
  return (
    <>
      <PageHeader
        title="Audit Log"
        description="Activity across your organization"
      />

      {/* Filters */}
      <div className="mb-6">
        <Input placeholder="Search events..." className="max-w-sm" />
      </div>

      {/* Audit Events */}
      <div className="space-y-0 divide-y divide-gray-200 rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
        {events.map((event) => {
          const Icon = eventIcons[event.type];
          return (
            <div
              key={event.id}
              className="flex items-center gap-4 bg-white px-4 py-3 dark:bg-gray-950"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
                <Icon size={16} className="text-gray-500 dark:text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 dark:text-gray-100">
                  <span className="font-medium">{event.user}</span> {event.action}{" "}
                  <span className="font-medium">{event.resource}</span>
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {event.details}
                </p>
              </div>
              <span className="font-mono text-xs text-gray-400 shrink-0">
                {formatRelativeTime(event.timestamp)}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
