"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  Search,
  Sparkles,
} from "lucide-react";
import { AppScope, PredictedBin, PriorityTier } from "@/types/smartbin";
import { cn } from "@/lib/utils";

interface DispatchTableProps {
  scope: AppScope;
  bins: PredictedBin[];
  selectedBinIds: string[];
  onToggleSelectBin: (binId: string) => void;
  onMarkCollected: (binId: string) => void;
  onExportCsv: (sortedBins: PredictedBin[]) => void;
}

type FilterTier = "All" | PriorityTier;

export function DispatchTable({
  scope,
  bins,
  selectedBinIds,
  onToggleSelectBin,
  onMarkCollected,
  onExportCsv,
}: DispatchTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTier, setFilterTier] = useState<FilterTier>("All");
  const isBbmp = scope === "bbmp";

  const counts = useMemo(() => {
    return bins.reduce(
      (acc, bin) => {
        acc.All += 1;
        acc[bin.priorityTier] += 1;
        return acc;
      },
      { All: 0, High: 0, Medium: 0, Low: 0 }
    );
  }, [bins]);

  const sortedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...bins]
      .filter((bin) => {
        const matchesTier =
          filterTier === "All" || bin.priorityTier === filterTier;
        const matchesQuery =
          !q ||
          bin.id.toLowerCase().includes(q) ||
          bin.zoneName.toLowerCase().includes(q) ||
          bin.zoneCategory.toLowerCase().includes(q) ||
          (bin.subZoneLabel?.toLowerCase().includes(q) ?? false) ||
          bin.wasteType.toLowerCase().includes(q);
        return matchesTier && matchesQuery;
      })
      .sort((a, b) => b.predictedFillPct - a.predictedFillPct);
  }, [bins, searchQuery, filterTier]);

  const getBadgeStyle = (tier: PriorityTier) => {
    if (tier === "High") {
      return {
        pill: "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-300",
        dot: "bg-red-500",
        bar: "bg-red-500",
      };
    }
    if (tier === "Medium") {
      return {
        pill: "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
        dot: "bg-amber-500",
        bar: "bg-amber-500",
      };
    }
    return {
      pill: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
      dot: "bg-emerald-500",
      bar: "bg-emerald-500",
    };
  };

  const selectedSet = new Set(selectedBinIds);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Actions */}
      <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isBbmp
              ? "BBMP Ward Transfer Dispatch Schedule"
              : "Prioritized Dispatch Schedule"}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {isBbmp
              ? "Municipal transfer stations ranked by predicted fill %, daily TPD load, and Wet/Dry/Inert breakdown."
              : "Bins ranked by predicted fill level. Check rows to force-include them in route optimization, or mark bins collected after servicing."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onExportCsv(sortedAndFiltered)}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 dark:border-slate-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          <span>Export Dispatch Sheet (CSV)</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              {
                id: "All",
                label: `All (${counts.All})`,
                cls: "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900",
              },
              {
                id: "High",
                label: `High (${counts.High})`,
                cls: "bg-red-600 text-white",
              },
              {
                id: "Medium",
                label: `Medium (${counts.Medium})`,
                cls: "bg-amber-500 text-slate-950",
              },
              {
                id: "Low",
                label: `Low (${counts.Low})`,
                cls: "bg-emerald-600 text-white",
              },
            ] as { id: FilterTier; label: string; cls: string }[]
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterTier(pill.id)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-bold transition",
                filterTier === pill.id
                  ? pill.cls
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isBbmp
                ? "Search ward, BBMP zone, or waste stream..."
                : "Search bin ID, zone, or waste type..."
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <th className="w-10 px-3 py-3 text-center">Route</th>
              <th className="px-3 py-3">{isBbmp ? "Ward ID" : "Bin ID"}</th>
              <th className="px-3 py-3">
                {isBbmp ? "Ward Transfer Point" : "Zone Name"}
              </th>
              <th className="px-3 py-3">
                {isBbmp ? "Waste Breakdown & Capacity" : "Category"}
              </th>
              <th className="px-3 py-3">Predicted Accumulation</th>
              <th className="px-3 py-3">Priority Badge</th>
              <th className="px-3 py-3">Last Cleared</th>
              <th className="px-3 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sortedAndFiltered.map((bin) => {
              const style = getBadgeStyle(bin.priorityTier);
              const isCleared = bin.predictedFillPct === 0;
              const isChecked =
                bin.priorityTier === "High" || selectedSet.has(bin.id);

              return (
                <tr
                  key={bin.id}
                  className={cn(
                    "transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40",
                    isCleared && "opacity-75"
                  )}
                >
                  <td className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={isChecked && !isCleared}
                      disabled={bin.priorityTier === "High" || isCleared}
                      onChange={() => onToggleSelectBin(bin.id)}
                      title={
                        bin.priorityTier === "High"
                          ? "High priority nodes are automatically included in routes"
                          : "Include this node in route optimization"
                      }
                      className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:opacity-60"
                    />
                  </td>
                  <td className="px-3 py-3 font-mono font-bold text-slate-700 dark:text-slate-300">
                    {bin.id}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {bin.zoneName}
                      </p>
                      {bin.subZoneLabel && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {bin.subZoneLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {bin.hoursUntilFull}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    {bin.wasteBreakdown ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {bin.capacityValue} {bin.capacityUnit}
                          </span>
                          <span className="text-slate-500">{bin.wasteType}</span>
                        </div>
                        <div className="flex h-1.5 w-44 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="bg-emerald-500"
                            style={{
                              width: `${bin.wasteBreakdown.wetOrganicPct}%`,
                            }}
                            title={`Wet/Organic: ${bin.wasteBreakdown.wetOrganicPct}%`}
                          />
                          <div
                            className="bg-sky-500"
                            style={{
                              width: `${bin.wasteBreakdown.dryRecyclablePct}%`,
                            }}
                            title={`Dry/Recyclable: ${bin.wasteBreakdown.dryRecyclablePct}%`}
                          />
                          <div
                            className="bg-slate-400"
                            style={{
                              width: `${bin.wasteBreakdown.domesticInertPct}%`,
                            }}
                            title={`Inert: ${bin.wasteBreakdown.domesticInertPct}%`}
                          />
                        </div>
                        <p className="text-[10px] text-slate-500">
                          Wet {bin.wasteBreakdown.wetOrganicPct}% • Dry{" "}
                          {bin.wasteBreakdown.dryRecyclablePct}% • Inert{" "}
                          {bin.wasteBreakdown.domesticInertPct}%
                        </p>
                      </div>
                    ) : (
                      <>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {bin.zoneCategory}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {bin.wasteType}
                        </p>
                      </>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {bin.predictedFillPct}%
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {bin.predictedLoad} {bin.loadUnit} / {bin.capacityValue}{" "}
                        {bin.capacityUnit}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          style.bar
                        )}
                        style={{ width: `${bin.predictedFillPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold",
                        style.pill
                      )}
                    >
                      <span className={cn("h-2 w-2 rounded-full", style.dot)} />
                      <span>{bin.priorityTier}</span>
                    </span>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {bin.recommendedAction}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-400">
                    {bin.lastClearedTime}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {isCleared ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Collected (0%)</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMarkCollected(bin.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Mark as Collected</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {sortedAndFiltered.length === 0 && (
          <div className="py-10 text-center text-xs text-slate-500">
            <Sparkles className="mx-auto mb-2 h-5 w-5 text-slate-400" />
            No nodes match your current filter or search query.
          </div>
        )}
      </div>
    </section>
  );
}
