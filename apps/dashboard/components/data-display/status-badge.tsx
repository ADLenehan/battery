import { Badge, type BadgeProps } from "@/components/ui/badge";

type DeploymentStatus = "deployed" | "building" | "failed" | "draft" | "cancelled";
type CredentialStatus = "active" | "revoked" | "expired" | "pending";

type Status = DeploymentStatus | CredentialStatus;

const statusConfig: Record<
  Status,
  { variant: BadgeProps["variant"]; label: string }
> = {
  // Deployment statuses
  deployed: { variant: "success", label: "Deployed" },
  building: { variant: "warning", label: "Building" },
  failed: { variant: "error", label: "Failed" },
  draft: { variant: "default", label: "Draft" },
  cancelled: { variant: "default", label: "Cancelled" },
  // Credential statuses
  active: { variant: "success", label: "Active" },
  revoked: { variant: "error", label: "Revoked" },
  expired: { variant: "warning", label: "Expired" },
  pending: { variant: "warning", label: "Pending" },
};

interface StatusBadgeProps {
  status: Status;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
