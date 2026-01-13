import { Badge, type BadgeProps } from "@/components/ui/badge";

type Severity = "critical" | "high" | "medium" | "moderate" | "low" | "info";

const severityConfig: Record<
  Severity,
  { variant: BadgeProps["variant"]; label: string }
> = {
  critical: { variant: "error", label: "Critical" },
  high: { variant: "error", label: "High" },
  medium: { variant: "warning", label: "Medium" },
  moderate: { variant: "warning", label: "Moderate" },
  low: { variant: "default", label: "Low" },
  info: { variant: "default", label: "Info" },
};

interface SeverityBadgeProps {
  severity: Severity;
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  const config = severityConfig[severity];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
