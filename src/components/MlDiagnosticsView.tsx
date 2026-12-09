"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import {
  Award,
  CheckCircle2,
  Cpu,
  FileCode2,
  GitBranch,
  Layers,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BenchmarkRow {
  model: string;
  r2: number;
  maePct: number;
  rmsePct: number;
  status: string;
  isSelected: boolean;
}

const BENCHMARK_MODELS: BenchmarkRow[] = [
  {
    model: "Random Forest",
    r2: 0.914,
    maePct: 4.2,
    rmsePct: 6.8,
    status: "Production Selected",
    isSelected: true,
  },
  {
    model: "Gradient Boosting",
    r2: 0.887,
    maePct: 5.1,
    rmsePct: 7.9,
    status: "Runner-Up",
    isSelected: false,
  },
  {
    model: "Linear Regression (Baseline)",
    r2: 0.692,
    maePct: 11.4,
    rmsePct: 14.2,
    status: "Baseline Reference",
    isSelected: false,
  },
];

const FEATURE_IMPORTANCE = [
  { feature: "Footfall Factor", importancePct: 34, color: "#10b981" },
  { feature: "Cyclical Hour Sin/Cos", importancePct: 22, color: "#0ea5e9" },
  { feature: "Weekend/Surge Indicator", importancePct: 18, color: "#f59e0b" },
  { feature: "3-Day Rolling Lag Average", importancePct: 16, color: "#8b5cf6" },
  { feature: "Functional Zone Category", importancePct: 10, color: "#ec4899" },
];

const PRIORITY_RULES = [
  {
    tier: "High (≥80%)",
    action: "Dispatch Required Immediately",
    description:
      "Included automatically in Nearest-Neighbor TSP route optimization for immediate compactor / crew pickup.",
    badgeClass:
      "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300",
    dotClass: "bg-red-500",
    borderClass: "border-red-200 dark:border-red-900/50",
  },
  {
    tier: "Medium (50-79%)",
    action: "Monitor for Next Shift",
    description:
      "Held on standby; can be optionally checked into the active collection route if fleet capacity allows.",
    badgeClass:
      "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    dotClass: "bg-amber-500",
    borderClass: "border-amber-200 dark:border-amber-900/50",
  },
  {
    tier: "Low (<50%)",
    action: "Defer / Skip Collection",
    description:
      "Skipped by route optimizer to eliminate unnecessary vehicle travel, diesel consumption, and CO₂ emissions.",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    dotClass: "bg-emerald-500",
    borderClass: "border-emerald-200 dark:border-emerald-900/50",
  },
];

export function MlDiagnosticsView() {
  return (
    <div className="space-y-6">
      {/* Model Architecture Summary Banner */}
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/40 p-6 shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Cpu className="h-3.5 w-3.5" />
              <span>AIML Model Validation &amp; Diagnostics</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Random Forest Regressor (100 estimators, max depth 12)
            </h2>
            <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              Trained on <strong className="text-slate-900 dark:text-white">12 months</strong> of historical collection logs using an 80/20 train-test split, cyclical sin/cos hour encoding, 3-day rolling lag averages, and zone-level footfall &amp; weekend surge indicators.
            </p>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Test R² Score
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                0.914
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Test MAE
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900 dark:text-white">
                4.2%
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:col-span-1">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Test RMSE
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900 dark:text-white">
                6.8%
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-200/70 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <GitBranch className="h-3.5 w-3.5 text-sky-600" />
            Train/Test Split: 80% / 20%
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Layers className="h-3.5 w-3.5 text-emerald-600" />
            Dataset Horizon: 12 Months Historical Logs
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <FileCode2 className="h-3.5 w-3.5 text-purple-600" />
            scripts/train_model.py
          </span>
        </div>
      </section>

      {/* Benchmark Table + Feature Importance Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Benchmark Comparison Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Award className="h-5 w-5 text-emerald-600" />
              <span>Benchmark Comparison Table</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Evaluated on held-out 20% validation split across 12 months of collection telemetry.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-3 py-3">Model</th>
                  <th className="px-3 py-3">R² Score</th>
                  <th className="px-3 py-3">MAE</th>
                  <th className="px-3 py-3">RMSE</th>
                  <th className="px-3 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {BENCHMARK_MODELS.map((row) => (
                  <tr
                    key={row.model}
                    className={cn(
                      row.isSelected
                        ? "bg-emerald-50/60 dark:bg-emerald-950/20"
                        : "hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    )}
                  >
                    <td className="px-3 py-3.5 font-bold text-slate-900 dark:text-white">
                      {row.model}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-3.5 font-mono text-sm font-extrabold",
                        row.isSelected
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-700 dark:text-slate-300"
                      )}
                    >
                      {row.r2.toFixed(3)}
                    </td>
                    <td className="px-3 py-3.5 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {row.maePct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3.5 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {row.rmsePct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                          row.isSelected
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        )}
                      >
                        {row.isSelected && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <strong className="text-slate-900 dark:text-white">
              Why Random Forest wins:
            </strong>{" "}
            Captures non-linear interactions between cyclical hour peaks, sudden weekend/festival surges, and zone-specific lag decay—cutting MAE by 63% compared to the Linear Regression baseline (4.2% vs 11.4%).
          </div>
        </section>

        {/* Feature Importance Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Feature Importance Breakdown
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Relative Gini importance weights across the 5 engineered predictors in the Random Forest model.
            </p>
          </div>

          <div className="h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={FEATURE_IMPORTANCE}
                layout="vertical"
                margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="rgba(148, 163, 184, 0.25)"
                />
                <XAxis
                  type="number"
                  domain={[0, 40]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={160}
                  tick={{ fontSize: 11, fill: "#475569", fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [`${value}%`, "Importance"]}
                />
                <Bar dataKey="importancePct" radius={[0, 6, 6, 0]} barSize={22}>
                  {FEATURE_IMPORTANCE.map((entry) => (
                    <Cell key={entry.feature} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Priority Rule Mapping */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 border-b border-slate-100 pb-3 dark:border-slate-800">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <ShieldAlert className="h-5 w-5 text-sky-600" />
            <span>Priority Rule Mapping</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Deterministic dispatch rules applied to predicted fill percentage outputs before TSP route generation.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PRIORITY_RULES.map((rule) => (
            <div
              key={rule.tier}
              className={cn(
                "rounded-xl border bg-slate-50/60 p-4 dark:bg-slate-950/50",
                rule.borderClass
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold",
                  rule.badgeClass
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", rule.dotClass)} />
                {rule.tier}
              </span>
              <h4 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                {rule.action}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
