"use client";

import type { LucideIcon } from "lucide-react";
import HelpTip from "./HelpTip";

export default function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  help,
  loading,
}: {
  label: string;
  value: string | number | null;
  sub?: string;
  icon: LucideIcon;
  help?: { title: string; body: React.ReactNode };
  loading?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card transition hover:shadow-cardHover">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-toss text-white">
            <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <span className="text-sm font-medium text-grey-600">{label}</span>
        </div>
        {help && <HelpTip title={help.title}>{help.body}</HelpTip>}
      </div>
      {loading ? (
        <div className="h-9 w-24 animate-pulse rounded-lg bg-grey-100" />
      ) : (
        <p className="tabular text-3xl font-bold text-grey-900">
          {value === null || value === undefined ? "—" : fmt(value)}
        </p>
      )}
      {sub && <p className="mt-1 text-[13px] text-grey-500">{sub}</p>}
    </div>
  );
}

function fmt(v: string | number): string {
  return typeof v === "string" ? v : v.toLocaleString("ko-KR");
}
