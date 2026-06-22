"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EventCount } from "@/lib/types";
import HelpTip from "./HelpTip";

export default function EventsBar({
  data,
  empty,
  help,
}: {
  data: EventCount[];
  empty?: string;
  help?: { title: string; body: React.ReactNode };
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-grey-900">
          상위 이벤트 (이벤트 수 기준)
        </h3>
        {help && <HelpTip title={help.title}>{help.body}</HelpTip>}
      </div>
      {data.length === 0 ? (
        <div className="flex h-[320px] items-center justify-center text-sm text-grey-400">
          {empty ?? "GA4 이벤트 데이터 없음"}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(320, data.length * 30)}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#F2F4F6" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: "#8B95A1", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: "#4E5968", fontSize: 12 }}
              width={150}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "#F9FAFB" }}
              contentStyle={{
                background: "#fff",
                border: "none",
                borderRadius: 12,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                color: "#191F28",
                fontSize: 13,
              }}
              formatter={(v: number, _n, p) => [
                `${v.toLocaleString("ko-KR")}회`,
                `사용자 ${(p.payload as EventCount).users.toLocaleString("ko-KR")}명`,
              ]}
            />
            <Bar dataKey="count" radius={[0, 6, 6, 0]} fill="#3182F6" barSize={16} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
