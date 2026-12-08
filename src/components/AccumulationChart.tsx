"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { Activity } from "lucide-react";
import { HourlyZoneForecast, ZoneCategory } from "@/types/smartbin";
import { ZONE_CATEGORIES } from "@/lib/campus-data";
import { cn } from "@/lib/utils";

interface AccumulationChartProps {
  data: HourlyZoneForecast[];
  weekendSurge: boolean;
  campusFestMode: boolean;
}

const ZONE_COLORS: Record<ZoneCategory, string> = {
  "Campus Canteen": "#ef4444",
  "Main Academic Block": "#3b82f6",
  "Student Hostels - Block A & B": "#f59e0b",
  "Central Library": "#10b981",
  "Administrative Block": "#8b5cf6",
  "Sports Complex & Ground": "#ec4899",
};

const SHORT_LABELS: Record<ZoneCategory, string> = {
  "Campus Canteen": "Canteen",
  "Main Academic Block": "Academic Block",
  "Student Hostels - Block A & B": "Hostels A & B",
  "Central Library": "Library",
  "Administrative Block": "Admin Block",
  "Sports Complex & Ground": "Sports Complex",
};

export function AccumulationChart({
  data,
  weekendSurge,
  campusFestMode,
}: AccumulationChartProps) {
  const [visibleZones, setVisibleZones] = useState<Set<ZoneCategory>>(
    () => new Set(ZONE_CATEGORIES)
  );

  const toggleZone = (zone: ZoneCategory) => {
    setVisibleZones((prev) => {
      const next = new Set(prev);
      if (next.has(zone)) {
        if (next.size > 1) next.delete(zone);
      } else {
        next.add(zone);
      }
      return next;
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Activity className="h-5 w-5 text-emerald-600" />
              <span>24-Hour Predicted Waste Accumulation by Zone</span>
            </h2>
            {weekendSurge && (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                Weekend Surge Active
              </span>
            )}
            {campusFestMode && (
              <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                Campus Fest Mode Active
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Simulated hourly bin fill % across all 6 BMSIT campus zones. Toggle pills to compare specific areas.
          </p>
        </div>

        {/* Interactive Zone Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {ZONE_CATEGORIES.map((zone) => {
            const active = visibleZones.has(zone);
            return (
              <button
                key={zone}
                type="button"
                onClick={() => toggleZone(zone)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                  active
                    ? "border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    : "border-slate-200 bg-white text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-950"
                )}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: ZONE_COLORS[zone] }}
                />
                <span>{SHORT_LABELS[zone]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 10, right: 16, left: -10, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.22)"
            />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 11, fill: "#64748b" }}
              interval={2}
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "10px",
                color: "#f8fafc",
                fontSize: "12px",
              }}
              formatter={(value: number, name: string) => [`${value}%`, name]}
            />
            <ReferenceLine
              y={80}
              stroke="#ef4444"
              strokeDasharray="5 5"
              label={{
                value: "80% Dispatch Threshold",
                position: "insideTopRight",
                fill: "#ef4444",
                fontSize: 11,
                fontWeight: 700,
              }}
            />
            <ReferenceLine
              y={50}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              label={{
                value: "50% Monitor Threshold",
                position: "insideBottomRight",
                fill: "#d97706",
                fontSize: 11,
                fontWeight: 600,
              }}
            />
            {ZONE_CATEGORIES.filter((z) => visibleZones.has(z)).map((zone) => (
              <Line
                key={zone}
                type="monotone"
                dataKey={zone}
                name={SHORT_LABELS[zone]}
                stroke={ZONE_COLORS[zone]}
                strokeWidth={2.4}
                dot={false}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
