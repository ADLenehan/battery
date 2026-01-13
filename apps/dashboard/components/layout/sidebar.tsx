"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Rocket,
  Folder,
  Key,
  Gear,
  ListChecks,
  SignOut,
  Lightning,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Overview", href: "/", icon: Rocket },
  { name: "Projects", href: "/projects", icon: Folder },
  { name: "Credentials", href: "/credentials", icon: Key },
  { name: "Audit Log", href: "/audit", icon: ListChecks },
  { name: "Settings", href: "/settings", icon: Gear },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center border-b border-gray-200 px-6">
        <Lightning size={24} weight="fill" className="text-blue-600" />
        <span className="ml-2 font-semibold text-gray-900">
          Battery
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-4">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-gray-100 text-gray-900"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon size={20} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User Menu */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-600">
            U
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-gray-900">
              User
            </p>
            <p className="truncate text-xs text-gray-500">
              user@example.com
            </p>
          </div>
          <Button variant="ghost" size="icon" className="shrink-0">
            <SignOut size={16} />
          </Button>
        </div>
      </div>
    </aside>
  );
}
