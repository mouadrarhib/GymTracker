"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_COLORS } from "./theme";
import { ChartTooltip, EmptyChartState } from "./ChartTooltip";
import type { ChartPoint } from "@/lib/analytics";

export function LineTrendChart({ data, valueSuffix = "" }: { data: ChartPoint[]; valueSuffix?: string }) {
  if (data.length === 0) return <EmptyChartState />;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis
          dataKey="x"
          stroke={CHART_COLORS.axis}
          tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke={CHART_COLORS.axis}
          tick={{ fontSize: 11, fill: CHART_COLORS.axis }}
          tickLine={false}
          axisLine={false}
          width={36}
        />
        <Tooltip
          content={<ChartTooltip valueSuffix={valueSuffix} />}
          cursor={{ stroke: CHART_COLORS.axis, strokeDasharray: "3 3" }}
        />
        <Line
          type="monotone"
          dataKey="y"
          stroke={CHART_COLORS.series}
          strokeWidth={2}
          dot={{ r: 4, fill: CHART_COLORS.series, stroke: CHART_COLORS.ring, strokeWidth: 2 }}
          activeDot={{ r: 5 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
