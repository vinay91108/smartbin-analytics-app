"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Cpu, History, TrendingUp } from "lucide-react";
import {
  AppScope,
  HistoricalCollectionRecord,
  PredictedBin,
  ZoneCategory,
} from "@/types/smartbin";
import { CAMPUS_ZONE_CATEGORIES } from "@/lib/campus-data";
import { BBMP_ZONE_CATEGORIES } from "@/lib/bbmp-data";
import { cn } from "@/lib/utils";

interface HistoricalLogsPanelProps {
  scope: AppScope;
  records: HistoricalCollectionRecord[];
  predictedBins: PredictedBin[];
}

export function HistoricalLogsPanel({
  scope,
  records,
  predictedBins,
}: HistoricalLogsPanelProps) {
  const [selectedZone, setSelectedZone] = useState<"All" | ZoneCategory>("All");
  const [selectedBinId, setSelectedBinId] = useState<string>(
    predictedBins[0]?.id ?? ""
  );

  useEffect(() => {
    setSelectedZone("All");
    setSelectedBinId(predictedBins[0]?.id ?? "");
  }, [scope, predictedBins]);

  const zoneOptions =
    scope === "bbmp" ? BBMP_ZONE_CATEGORIES : CAMPUS_ZONE_CATEGORIES;

  const filteredRecords = useMemo(() => {
    if (selectedZone === "All") return records;
    return records.filter((r) => r.zoneCategory === selectedZone);
  }, [records, selectedZone]);

  const inspectedBin =
    predictedBins.find((b) => b.id === selectedBinId) ?? predictedBins[0];

  return (
    <div className="space-y-6">
      {/* Regression Simulator Transparency Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Cpu className="h-5 w-5 text-emerald-600" />
              <span>Transparent Regression &amp; Lag Feature Breakdown</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Inspect how the predictive model computes fill % and{" "}
              {scope === "bbmp" ? "tonnage (T)" : "weight (kg)"} from lag averages and shift modifiers.
            </p>
          </div>

          <select
            value={inspectedBin?.id ?? ""}
            onChange={(e) => setSelectedBinId(e.target.value)}
            aria-label="Inspect prediction features"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {predictedBins.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} — {b.zoneName} ({b.predictedFillPct}%)
              </option>
            ))}
          </select>
        </div>

        {inspectedBin && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Forecasted Output
              </p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
                {inspectedBin.predictedFillPct}%
              </p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Est. {inspectedBin.predictedLoad} {inspectedBin.loadUnit} /{" "}
                {inspectedBin.capacityValue} {inspectedBin.capacityUnit}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                  Confidence: {inspectedBin.confidencePct}%
                </span>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {inspectedBin.priorityTier} Tier
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-3">
              {inspectedBin.featureContributions.map((fc) => (
                <div
                  key={fc.feature}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {fc.feature}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-[11px] font-bold",
                        fc.impactPct >= 0
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      )}
                    >
                      {fc.impactPct >= 0 ? `+${fc.impactPct}%` : `${fc.impactPct}%`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {fc.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Historical Collection Records Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <History className="h-5 w-5 text-sky-600" />
              <span>
                {scope === "bbmp"
                  ? "BBMP Municipal Collection Archive & Lag Averages"
                  : "Historical Collection Records & Lag Averages"}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              In-memory operational archive of recorded waste loads (
              {scope === "bbmp" ? "Tonnes" : "kg"}), fill trends, and 24-hour / 7-day rolling lag benchmarks.
            </p>
          </div>

          <select
            value={selectedZone}
            onChange={(e) =>
              setSelectedZone(e.target.value as "All" | ZoneCategory)
            }
            aria-label="Filter historical records by zone"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            <option value="All">All Zones ({records.length})</option>
            {zoneOptions.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-3 py-3">Log ID</th>
                <th className="px-3 py-3">Timestamp</th>
                <th className="px-3 py-3">Day &amp; Shift</th>
                <th className="px-3 py-3">
                  {scope === "bbmp" ? "Ward / Corridor" : "Zone / Bin"}
                </th>
                <th className="px-3 py-3">Recorded Load</th>
                <th className="px-3 py-3">Fill % Trend</th>
                <th className="px-3 py-3">Lag-24h Avg</th>
                <th className="px-3 py-3">7-Day Avg Load</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRecords.map((rec) => (
                <tr
                  key={rec.recordId}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-3 py-3 font-mono font-semibold text-slate-600 dark:text-slate-400">
                    {rec.recordId}
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {rec.timestamp}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {rec.dayOfWeek} • {rec.shift}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {rec.zoneName}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {rec.binId} • {rec.zoneCategory}
                    </p>
                  </td>
                  <td className="px-3 py-3 font-bold text-slate-900 dark:text-white">
                    {rec.recordedLoad.toFixed(1)} {rec.loadUnit}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                        rec.fillPctAtCollection >= 80
                          ? "bg-red-500/15 text-red-700 dark:text-red-300"
                          : rec.fillPctAtCollection >= 50
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      )}
                    >
                      <TrendingUp className="h-3 w-3" />
                      {rec.fillPctAtCollection}%
                    </span>
                  </td>
                  <td className="px-3 py-3 font-semibold text-slate-700 dark:text-slate-300">
                    {rec.lag24hAvgFillPct}%
                  </td>
                  <td className="px-3 py-3 font-semibold text-slate-700 dark:text-slate-300">
                    {rec.rolling7dAvgLoad.toFixed(1)} {rec.loadUnit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
