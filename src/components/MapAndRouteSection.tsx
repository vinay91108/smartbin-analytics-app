"use client";

import React from "react";
import {
  Route,
  Compass,
  Fuel,
  Leaf,
  Clock,
  Navigation,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  MapPin,
  Send,
  Truck,
} from "lucide-react";
import {
  AppScope,
  CampusDepot,
  DispatchedDriverRoute,
  OptimizedRouteResult,
  PredictedBin,
} from "@/types/smartbin";
import { CampusMapWrapper } from "./CampusMapWrapper";
import { cn } from "@/lib/utils";

interface MapAndRouteSectionProps {
  scope: AppScope;
  center: [number, number];
  defaultZoom: number;
  depot: CampusDepot;
  bins: PredictedBin[];
  optimizedRoute: OptimizedRouteResult | null;
  dispatchedDriverRoute: DispatchedDriverRoute | null;
  includeMediumInRoute: boolean;
  onToggleIncludeMedium: (val: boolean) => void;
  selectedBinIds: string[];
  onGenerateRoute: () => void;
  onSendRouteToDriver: () => void;
  onOpenDriverPortal: () => void;
  onClearRoute: () => void;
  onMarkCollected: (binId: string) => void;
  focusTrigger: number;
  onRecenterMap: () => void;
}

export function MapAndRouteSection({
  scope,
  center,
  defaultZoom,
  depot,
  bins,
  optimizedRoute,
  dispatchedDriverRoute,
  includeMediumInRoute,
  onToggleIncludeMedium,
  selectedBinIds,
  onGenerateRoute,
  onSendRouteToDriver,
  onOpenDriverPortal,
  onClearRoute,
  onMarkCollected,
  focusTrigger,
  onRecenterMap,
}: MapAndRouteSectionProps) {
  const isBbmp = scope === "bbmp";
  const highCount = bins.filter((b) => b.priorityTier === "High").length;
  const mediumCount = bins.filter((b) => b.priorityTier === "Medium").length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Legend */}
      <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {isBbmp
                ? "BBMP Bengaluru Ward Transfer Map & Compactor Route"
                : "Campus Collection Map & Route Optimizer"}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {isBbmp
                ? "Bengaluru Municipal Grid (12.9716° N, 77.5946° E)"
                : "BMSIT Yelahanka, Bengaluru (13.1332° N, 77.5683° E)"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {isBbmp
              ? "Click any ward transfer pin for TPD capacity and Wet % vs Dry % breakdown, or optimize a compactor truck route from BBMP North Transfer Facility."
              : "Click any pin to inspect predicted fill, waste category, and last cleared timestamp, or generate an optimal Nearest-Neighbor TSP route from the Depot."}
          </p>
        </div>

        {/* Priority Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span className="h-3 w-3 rounded-full bg-red-500 ring-4 ring-red-500/20" />
            High (&ge;80%)
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span className="h-3 w-3 rounded-full bg-amber-500 ring-4 ring-amber-500/20" />
            Medium (50–79%)
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <span className="h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
            Low (&lt;50%)
          </span>
          <button
            type="button"
            onClick={onRecenterMap}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Compass className="h-3.5 w-3.5 text-sky-500" />
            <span>Re-center</span>
          </button>
        </div>
      </div>

      {/* Main Split: Leaflet Map + Route Turn-by-Turn Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Map Column */}
        <div className="lg:col-span-2">
          <CampusMapWrapper
            scope={scope}
            center={center}
            defaultZoom={defaultZoom}
            depot={depot}
            bins={bins}
            optimizedRoute={optimizedRoute}
            onMarkCollected={onMarkCollected}
            focusTrigger={focusTrigger}
          />
        </div>

        {/* Route Optimizer Control & Turn Sequence Column */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <Route className="h-4 w-4 text-sky-500" />
                  <span>
                    {isBbmp
                      ? "Compactor Truck Route Planner"
                      : "Dynamic Route Planner"}
                  </span>
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Nearest-Neighbor TSP from {depot.name}
                </p>
              </div>
              {optimizedRoute && (
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Route Inclusion Options */}
            <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {isBbmp
                    ? "Critical Overload Wards (auto-included)"
                    : "High Priority bins (auto-included)"}
                </span>
                <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-bold text-red-700 dark:text-red-300">
                  {highCount}
                </span>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Include Medium Priority ({mediumCount})
                </span>
                <input
                  type="checkbox"
                  checked={includeMediumInRoute}
                  onChange={(e) => onToggleIncludeMedium(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
              </label>

              {selectedBinIds.length > 0 && (
                <p className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                  + {selectedBinIds.length} custom node(s) checked in Dispatch Table
                </p>
              )}
            </div>

            {/* Generate Route CTA */}
            <button
              type="button"
              onClick={onGenerateRoute}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.99]"
            >
              <Navigation className="h-4 w-4" />
              <span>Generate Optimized Collection Route</span>
            </button>

            {/* Route Results */}
            {optimizedRoute ? (
              <div className="space-y-3">
                {optimizedRoute.servicedBinsCount === 0 ? (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <div className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {isBbmp
                          ? "No wards currently overloaded!"
                          : "No bins currently require dispatch!"}
                      </span>
                    </div>
                    <p className="mt-1">
                      All {optimizedRoute.totalBinsCount}{" "}
                      {isBbmp ? "wards" : "bins"} are below dispatch thresholds.
                      100% routine trip diesel &amp; CO₂ saved.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Savings Grid */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-slate-500">
                          <MapPin className="h-3 w-3 text-sky-500" />
                          <span>Distance</span>
                        </div>
                        <p className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
                          {optimizedRoute.optimizedDistanceKm} km
                        </p>
                        <p className="text-[10px] text-slate-500">
                          vs {optimizedRoute.baselineDistanceKm} km all
                        </p>
                      </div>

                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                          <Fuel className="h-3 w-3" />
                          <span>{isBbmp ? "Diesel" : "Fuel"}</span>
                        </div>
                        <p className="mt-0.5 text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                          {optimizedRoute.fuelSavedLiters} L
                        </p>
                        <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                          {optimizedRoute.fuelSavedPct}% saved
                        </p>
                      </div>

                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                        <div className="flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                          <Leaf className="h-3 w-3" />
                          <span>CO₂ Cut</span>
                        </div>
                        <p className="mt-0.5 text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                          {optimizedRoute.co2SavedKg >= 1000
                            ? `${optimizedRoute.co2SavedTonnes} t`
                            : `${optimizedRoute.co2SavedKg} kg`}
                        </p>
                        <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
                          -{optimizedRoute.co2SavedPct}% emissions
                        </p>
                      </div>
                    </div>

                    {/* Stops & Duration Bar */}
                    <div className="flex items-center justify-between rounded-lg bg-slate-200/60 px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <span>
                        Servicing {optimizedRoute.servicedBinsCount} of{" "}
                        {optimizedRoute.totalBinsCount}{" "}
                        {isBbmp ? "wards" : "bins"} (
                        {optimizedRoute.skippedBinsCount} skipped)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-sky-500" />
                        ~{optimizedRoute.estimatedDurationMins} mins
                      </span>
                    </div>

                    {/* Step-by-step Turn Sequence */}
                    <div className="max-h-[170px] space-y-1.5 overflow-y-auto pr-1">
                      {optimizedRoute.stops.map((stop, idx) => (
                        <div
                          key={`${stop.id}-${stop.stepNumber}`}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs",
                            stop.isDepot
                              ? "border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80"
                              : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold",
                                stop.isDepot
                                  ? "bg-slate-800 text-sky-300"
                                  : stop.priorityTier === "High"
                                  ? "bg-red-500 text-white"
                                  : "bg-amber-500 text-slate-950"
                              )}
                            >
                              {stop.stepNumber}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900 dark:text-white">
                                Step {stop.stepNumber}: {stop.label}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {idx === 0
                                  ? "Origin Hub"
                                  : `+${stop.legDistanceKm} km leg (${stop.cumulativeDistanceKm} km total)`}
                              </p>
                            </div>
                          </div>

                          {!stop.isDepot && stop.predictedFillPct !== undefined ? (
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                                stop.priorityTier === "High"
                                  ? "bg-red-500/15 text-red-700 dark:text-red-300"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              )}
                            >
                              {stop.predictedFillPct}%
                            </span>
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Send Route Notification to Driver CTA */}
                    <div className="space-y-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={onSendRouteToDriver}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Route Notification to Driver</span>
                      </button>

                      {dispatchedDriverRoute && (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 p-2.5 text-[11px] text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span className="inline-flex items-center gap-1.5">
                              <Truck className="h-3.5 w-3.5 text-emerald-600" />
                              Dispatched to {dispatchedDriverRoute.vehicleId}
                            </span>
                            <span className="text-[10px] font-normal text-emerald-700 dark:text-emerald-300">
                              {dispatchedDriverRoute.dispatchedAt}
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] text-emerald-800/80 dark:text-emerald-300/80">
                            Push / WhatsApp manifest sent with{" "}
                            {dispatchedDriverRoute.route.servicedBinsCount} pickup stops.
                          </p>
                          <button
                            type="button"
                            onClick={onOpenDriverPortal}
                            className="mt-1.5 inline-flex items-center gap-1 font-bold text-emerald-700 underline hover:text-emerald-900 dark:text-emerald-300"
                          >
                            <span>Open 2. Pickup Driver App</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white/70 p-4 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <Route className="mx-auto h-6 w-6 text-slate-400" />
                <p className="mt-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No route generated yet
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Click &ldquo;Generate Optimized Collection Route&rdquo; to compute the shortest{" "}
                  {isBbmp ? "compactor truck path" : "pickup path"} and diesel/CO₂ savings.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
