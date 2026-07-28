"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_COLORS } from "./theme";
import { ChartTooltip, EmptyChartState } from "./ChartTooltip";
import type { ChartPoint } from "@/lib/analytics";

export function VolumeBarChart({ data, valueSuffix = "" }: { data: ChartPoint[]; valueSuffix?: string }) {
  if (data.length === 0) return <EmptyChartState />;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="32%">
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
        <Tooltip content={<ChartTooltip valueSuffix={valueSuffix} />} cursor={{ fill: CHART_COLORS.grid }} />
        <Bar dataKey="y" fill={CHART_COLORS.series} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
