"use client";

import React from "react";
import {
  AlertOctagon,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  Navigation,
  Route,
  Truck,
} from "lucide-react";
import {
  DispatchedDriverRoute,
  PredictedBin,
} from "@/types/smartbin";
import { BULK_ESTABLISHMENTS } from "@/lib/establishments";
import { cn } from "@/lib/utils";

interface DriverPortalViewProps {
  dispatchedRoute: DispatchedDriverRoute | null;
  allNodes: PredictedBin[];
  collectedTodayCount: number;
  onDriverMarkCollected: (stopId: string) => void;
  onDriverFlagFalseReport: (stopId: string) => void;
  onGoToSupervisor: () => void;
}

export function DriverPortalView({
  dispatchedRoute,
  allNodes,
  collectedTodayCount,
  onDriverMarkCollected,
  onDriverFlagFalseReport,
  onGoToSupervisor,
}: DriverPortalViewProps) {
  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
  const establishmentByNode = new Map(
    BULK_ESTABLISHMENTS.map((e) => [e.linkedNodeId, e])
  );

  if (!dispatchedRoute) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600">
            <Truck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
            Pickup Driver App — Vehicle KA-01-MG-4412
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            No active collection manifest has been dispatched yet. Generate an optimized route on the Supervisor Dashboard and click{" "}
            <strong className="text-slate-700 dark:text-slate-200">
              &ldquo;Send Route Notification to Driver&rdquo;
            </strong>{" "}
            to receive live turn-by-turn stops here.
          </p>
          <button
            type="button"
            onClick={onGoToSupervisor}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sky-700"
          >
            <Route className="h-4 w-4" />
            <span>Go to 1. Supervisor Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  const pickupStops = dispatchedRoute.route.stops.filter((s) => !s.isDepot);
  const completedCount = pickupStops.filter(
    (s) =>
      dispatchedRoute.stopStatuses[s.id] === "collected" ||
      dispatchedRoute.stopStatuses[s.id] === "flagged"
  ).length;
  const progressPct =
    pickupStops.length > 0
      ? Math.round((completedCount / pickupStops.length) * 100)
      : 100;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Active Push / WhatsApp Route Notification Alert */}
      <section className="rounded-2xl border border-sky-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 p-5 text-white shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Active Route Dispatched
                </span>
                <span className="font-mono text-xs text-sky-300">
                  {dispatchedRoute.dispatchId}
                </span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold">
                Vehicle {dispatchedRoute.vehicleId}
              </h2>
              <p className="text-xs text-slate-300">
                Dispatched at {dispatchedRoute.dispatchedAt} •{" "}
                {dispatchedRoute.scope === "bbmp"
                  ? "BBMP Bengaluru Compactor Run"
                  : "BMSIT Campus Utility Run"}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-white/10 px-3 py-2 text-right">
            <p className="text-[10px] font-semibold uppercase text-slate-300">
              Collected Today
            </p>
            <p className="text-xl font-extrabold text-emerald-300">
              {collectedTodayCount}
            </p>
          </div>
        </div>

        {/* Route Summary Metrics & Progress */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-white/5 p-3 text-xs">
          <div>
            <span className="block text-[10px] text-slate-400">Stops</span>
            <span className="font-bold">
              {completedCount} / {pickupStops.length} Done
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400">Distance</span>
            <span className="font-bold">
              {dispatchedRoute.route.optimizedDistanceKm} km
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-slate-400">Est. Time</span>
            <span className="inline-flex items-center gap-1 font-bold">
              <Clock className="h-3 w-3 text-sky-300" />~
              {dispatchedRoute.route.estimatedDurationMins} mins
            </span>
          </div>
        </div>

        <div className="mt-3 space-y-1">
          <div className="flex justify-between text-[11px] font-semibold text-slate-300">
            <span>Shift Manifest Completion</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Mobile-First Ordered Stop Cards */}
      <section className="space-y-3">
        {dispatchedRoute.route.stops.map((stop, index) => {
          if (stop.isDepot) {
            return (
              <div
                key={`${stop.id}-${stop.stepNumber}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-100/90 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-xs font-extrabold text-sky-300">
                    {stop.stepNumber}
                  </span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {stop.label}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {index === 0
                        ? "Start Point — Depart Hub"
                        : `Final Return (+${stop.legDistanceKm} km • ${stop.cumulativeDistanceKm} km total)`}
                    </p>
                  </div>
                </div>
                <Navigation className="h-4 w-4 text-slate-400" />
              </div>
            );
          }

          const liveNode = nodeMap.get(stop.id);
          const establishment = establishmentByNode.get(stop.id);
          const stopStatus = dispatchedRoute.stopStatuses[stop.id] ?? "pending";
          const currentFillPct =
            liveNode?.predictedFillPct ?? stop.predictedFillPct ?? 0;
          const isCollected =
            stopStatus === "collected" || currentFillPct === 0;
          const isFlagged = stopStatus === "flagged";

          return (
            <div
              key={`${stop.id}-${stop.stepNumber}`}
              className={cn(
                "rounded-2xl border bg-white p-4 shadow-sm transition dark:bg-slate-900",
                isCollected
                  ? "border-emerald-300 bg-emerald-50/30 dark:border-emerald-900/60 dark:bg-emerald-950/15"
                  : isFlagged
                  ? "border-amber-300 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15"
                  : "border-slate-200 dark:border-slate-800"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                      isCollected
                        ? "bg-emerald-600 text-white"
                        : isFlagged
                        ? "bg-amber-500 text-slate-950"
                        : "bg-red-600 text-white"
                    )}
                  >
                    {stop.stepNumber}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-slate-500">
                        {stop.id}
                      </span>
                      {establishment && (
                        <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                          {establishment.name}
                        </span>
                      )}
                      {liveNode?.hasPickupNotice && (
                        <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                          Hotel Pickup Request
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {stop.label}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 text-sky-500" />
                      <span>
                        +{stop.legDistanceKm} km from previous stop (
                        {stop.cumulativeDistanceKm} km total)
                      </span>
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={cn(
                      "inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold",
                      isCollected
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : currentFillPct >= 80
                        ? "bg-red-500/15 text-red-700 dark:text-red-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {currentFillPct}% Fill
                  </span>
                  {liveNode && (
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      {liveNode.predictedLoad} {liveNode.loadUnit}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isCollected}
                  onClick={() => onDriverMarkCollected(stop.id)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition",
                    isCollected
                      ? "cursor-not-allowed bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 active:scale-[0.99]"
                  )}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {isCollected ? "Collected (0% — Low)" : "Mark Collected"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isFlagged || isCollected}
                  onClick={() => onDriverFlagFalseReport(stop.id)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition",
                    isFlagged
                      ? "cursor-not-allowed border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                      : isCollected
                      ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800"
                      : "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                  )}
                >
                  {isFlagged ? (
                    <>
                      <AlertOctagon className="h-4 w-4" />
                      <span>False Report Fined (₹2,500)</span>
                    </>
                  ) : (
                    <>
                      <Flag className="h-4 w-4" />
                      <span>Flag False Report (₹2,500)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={onGoToSupervisor}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:underline dark:text-sky-400"
        >
          <span>Return to 1. Supervisor Dashboard Map</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
