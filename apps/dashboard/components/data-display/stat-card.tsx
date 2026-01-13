import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: number | string;
  icon?: Icon;
  trend?: { value: number; direction: "up" | "down" };
  href?: string;
}

export function StatCard({ label, value, icon: Icon, trend, href }: StatCardProps) {
  const content = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {label}
        </span>
        {Icon && (
          <Icon size={20} className="text-gray-400 dark:text-gray-500" />
        )}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-3xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">
          {typeof value === "number" ? value.toLocaleString() : value}
        </span>
        {trend && (
          <span
            className={cn(
              "text-sm font-medium",
              trend.direction === "up" ? "text-green-600" : "text-red-600"
            )}
          >
            {trend.direction === "up" ? "+" : "-"}
            {trend.value}%
          </span>
        )}
      </div>
    </>
  );

  const className = cn(
    "rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900",
    href && "transition-colors hover:border-gray-300 dark:hover:border-gray-700"
  );

  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
