"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TimeSeriesPoint } from "@/lib/types";
import HelpTip from "./HelpTip";

export default function TrendChart({
  title,
  data,
  color = "#3182F6",
  empty,
  help,
}: {
  title: string;
  data: TimeSeriesPoint[];
  color?: string;
  empty?: string;
  help?: { title: string; body: React.ReactNode };
}) {
  const gid = title.replace(/\s/g, "");
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-grey-900">{title}</h3>
        {help && <HelpTip title={help.title}>{help.body}</HelpTip>}
      </div>
      {data.length === 0 ? (
        <Placeholder text={empty ?? "데이터 없음"} />
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${gid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F2F4F6" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "#8B95A1", fontSize: 12 }}
              tickFormatter={(d: string) => d.slice(5).replace("-", "/")}
              minTickGap={28}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#8B95A1", fontSize: 12 }}
              width={44}
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: "#fff",
                border: "none",
                borderRadius: 12,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                color: "#191F28",
                fontSize: 13,
              }}
              labelStyle={{ color: "#8B95A1", marginBottom: 4 }}
              formatter={(v: number) => [v.toLocaleString("ko-KR") + "명", "사용자"]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2.5}
              fill={`url(#grad-${gid})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

function Placeholder({ text }: { text: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center text-sm text-grey-400">
      {text}
    </div>
  );
}
