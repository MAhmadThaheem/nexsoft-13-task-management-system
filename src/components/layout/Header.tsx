"use client";

import { Search, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface HeaderProps {
  breadcrumbs?: { label: string; href?: string }[];
  className?: string;
}

export function Header({
  breadcrumbs = [{ label: "Dashboard" }],
  className,
}: HeaderProps) {
  return (
    <header
      className={cn(
        "flex h-12 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4",
        className
      )}
    >
      <nav className="flex items-center gap-1 text-xs tracking-tight">
        {breadcrumbs.map((crumb, index) => (
          <div key={crumb.label} className="flex items-center gap-1">
            {index > 0 && (
              <ChevronRight className="h-3 w-3 text-zinc-600" />
            )}
            <span
              className={cn(
                index === breadcrumbs.length - 1
                  ? "font-medium text-zinc-50"
                  : "text-zinc-500"
              )}
            >
              {crumb.label}
            </span>
          </div>
        ))}
      </nav>

      <div className="relative w-64">
        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
        <input
          type="search"
          placeholder="Search issues..."
          className="h-8 w-full rounded-md border border-zinc-800 bg-zinc-900 pl-8 pr-3 text-xs text-zinc-50 placeholder:text-zinc-600 transition-colors focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
        />
        <kbd className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-600 sm:inline">
          ⌘K
        </kbd>
      </div>
    </header>
  );
}
