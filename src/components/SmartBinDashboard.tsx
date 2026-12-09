"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  Gauge,
  GraduationCap,
  History,
  LayoutDashboard,
  Leaf,
  Moon,
  PartyPopper,
  Recycle,
  RotateCcw,
  Route,
  Sun,
  Trash2,
  Users,
} from "lucide-react";
import {
  BMSIT_CENTER,
  CAMPUS_CHART_SERIES,
  CAMPUS_DEPOT,
  DEFAULT_SIMULATION_SETTINGS,
  HISTORICAL_COLLECTION_RECORDS,
  INITIAL_CAMPUS_BINS,
} from "@/lib/campus-data";
import {
  BBMP_CENTER,
  BBMP_CHART_SERIES,
  BBMP_DEPOT,
  BBMP_HISTORICAL_RECORDS,
  INITIAL_BBMP_WARDS,
} from "@/lib/bbmp-data";
import {
  generate24HourZoneForecast,
  predictAllBins,
} from "@/lib/predictor";
import { optimizeCollectionRoute } from "@/lib/route-optimizer";
import {
  AppScope,
  CampusBin,
  DayOfWeek,
  HistoricalCollectionRecord,
  OptimizedRouteResult,
  PredictedBin,
  ShiftType,
  SimulationSettings,
} from "@/types/smartbin";
import { cn } from "@/lib/utils";
import { MapAndRouteSection } from "./MapAndRouteSection";
import { AccumulationChart } from "./AccumulationChart";
import { DispatchTable } from "./DispatchTable";
import { HistoricalLogsPanel } from "./HistoricalLogsPanel";
import { MlDiagnosticsView } from "./MlDiagnosticsView";

type ActiveView = "operations" | "diagnostics" | "history";

const DAYS: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS: ShiftType[] = ["Morning", "Afternoon", "Evening"];

export function SmartBinDashboard() {
  const [scope, setScope] = useState<AppScope>("bbmp");
  const [activeView, setActiveView] = useState<ActiveView>("operations");

  const [campusBins, setCampusBins] =
    useState<CampusBin[]>(INITIAL_CAMPUS_BINS);
  const [bbmpWards, setBbmpWards] =
    useState<CampusBin[]>(INITIAL_BBMP_WARDS);

  const [campusRecords, setCampusRecords] = useState<
    HistoricalCollectionRecord[]
  >(HISTORICAL_COLLECTION_RECORDS);
  const [bbmpRecords, setBbmpRecords] = useState<HistoricalCollectionRecord[]>(
    BBMP_HISTORICAL_RECORDS
  );

  const [settings, setSettings] = useState<SimulationSettings>(
    DEFAULT_SIMULATION_SETTINGS
  );
  const [includeMediumInRoute, setIncludeMediumInRoute] = useState(false);
  const [selectedBinIds, setSelectedBinIds] = useState<string[]>([]);
  const [routeActive, setRouteActive] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const isBbmp = scope === "bbmp";

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const activeBins = isBbmp ? bbmpWards : campusBins;
  const activeRecords = isBbmp ? bbmpRecords : campusRecords;
  const activeDepot = isBbmp ? BBMP_DEPOT : CAMPUS_DEPOT;
  const activeCenter = isBbmp ? BBMP_CENTER : BMSIT_CENTER;
  const activeZoom = isBbmp ? 11 : 17;
  const activeChartSeries = isBbmp ? BBMP_CHART_SERIES : CAMPUS_CHART_SERIES;

  const predictedBins = useMemo(
    () => predictAllBins(activeBins, settings),
    [activeBins, settings]
  );

  const hourlyForecast = useMemo(
    () => generate24HourZoneForecast(scope, settings),
    [scope, settings]
  );

  // Preview route savings continuously for KPI ribbon, and pass to map when routeActive is true
  const computedRoute: OptimizedRouteResult = useMemo(
    () =>
      optimizeCollectionRoute(scope, predictedBins, activeDepot, {
        includeMedium: includeMediumInRoute,
        selectedBinIds,
      }),
    [scope, predictedBins, activeDepot, includeMediumInRoute, selectedBinIds]
  );

  const activeRoute = routeActive ? computedRoute : null;

  const kpiMetrics = useMemo(() => {
    const totalCount = predictedBins.length;
    const highCount = predictedBins.filter(
      (b) => b.priorityTier === "High"
    ).length;
    const mediumCount = predictedBins.filter(
      (b) => b.priorityTier === "Medium"
    ).length;
    const lowCount = predictedBins.filter(
      (b) => b.priorityTier === "Low"
    ).length;
    const avgFill =
      totalCount > 0
        ? Math.round(
            predictedBins.reduce((sum, b) => sum + b.predictedFillPct, 0) /
              totalCount
          )
        : 0;
    const totalLoad = predictedBins
      .reduce((sum, b) => sum + b.predictedLoad, 0)
      .toFixed(1);

    return {
      totalCount,
      highCount,
      mediumCount,
      lowCount,
      avgFill,
      totalLoad,
      fuelSavedLiters: computedRoute.fuelSavedLiters,
      savingsPct: computedRoute.fuelSavedPct,
      co2SavedKg: computedRoute.co2SavedKg,
      co2SavedTonnes: computedRoute.co2SavedTonnes,
    };
  }, [predictedBins, computedRoute]);

  const handleSwitchScope = (nextScope: AppScope) => {
    if (nextScope === scope) return;
    setScope(nextScope);
    setSelectedBinIds([]);
    setRouteActive(false);
    setFocusTrigger((n) => n + 1);
    setToastMessage(
      nextScope === "bbmp"
        ? "Switched to BBMP Bengaluru City — 10 Ward Transfer Points loaded."
        : "Switched to BMSIT Campus — 10 Campus Bins loaded."
    );
  };

  const handleMarkCollected = (binId: string) => {
    const targetPredicted = predictedBins.find((b) => b.id === binId);
    if (!targetPredicted || targetPredicted.predictedFillPct === 0) return;

    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(
      now.getHours()
    ).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const newRecord: HistoricalCollectionRecord = {
      recordId: `${isBbmp ? "BBMP" : "LOG"}-${
        (isBbmp ? 8825 : 1049) + activeRecords.length
      }`,
      scope,
      binId: targetPredicted.id,
      zoneName: targetPredicted.zoneName,
      zoneCategory: targetPredicted.zoneCategory,
      timestamp: formattedDate,
      dayOfWeek: settings.dayOfWeek,
      shift: settings.shift,
      recordedLoad: targetPredicted.predictedLoad,
      loadUnit: targetPredicted.loadUnit,
      fillPctAtCollection: targetPredicted.predictedFillPct,
      lag24hAvgFillPct: targetPredicted.lagStats.lag24hAvgFillPct,
      rolling7dAvgLoad: targetPredicted.lagStats.rolling7dAvgLoad,
    };

    const updateBinsFn = (prev: CampusBin[]) =>
      prev.map((bin) =>
        bin.id === binId
          ? {
              ...bin,
              currentFillPct: 0,
              isClearedThisShift: true,
              lastClearedTime: "Just now (0%)",
            }
          : bin
      );

    if (isBbmp) {
      setBbmpRecords((prev) => [newRecord, ...prev]);
      setBbmpWards(updateBinsFn);
    } else {
      setCampusRecords((prev) => [newRecord, ...prev]);
      setCampusBins(updateBinsFn);
    }

    setSelectedBinIds((prev) => prev.filter((id) => id !== binId));
    setToastMessage(
      `${targetPredicted.zoneName} (${targetPredicted.id}) marked collected — fill reset to 0%.`
    );
  };

  const handleGenerateRoute = () => {
    setRouteActive(true);
    setFocusTrigger((n) => n + 1);
    mapSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });

    if (computedRoute.servicedBinsCount === 0) {
      setToastMessage(
        isBbmp
          ? "All 10 BBMP wards are below priority thresholds — 0 compactor trips needed."
          : "All bins are below priority thresholds — 0 pickups needed right now!"
      );
    } else {
      setToastMessage(
        `Optimized ${isBbmp ? "compactor" : "collection"} route ready: ${
          computedRoute.servicedBinsCount
        } stops • ${computedRoute.optimizedDistanceKm} km (${
          computedRoute.fuelSavedLiters
        } L diesel saved).`
      );
    }
  };

  const handleToggleSelectBin = (binId: string) => {
    setSelectedBinIds((prev) =>
      prev.includes(binId)
        ? prev.filter((id) => id !== binId)
        : [...prev, binId]
    );
  };

  const handleExportCsv = (sortedBins: PredictedBin[]) => {
    const escapeCsv = (val: string | number) => {
      const str = String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = isBbmp
      ? [
          "Ward ID",
          "Ward Transfer Point",
          "BBMP Zone",
          "Corridor Category",
          "Capacity (TPD)",
          "Wet (%)",
          "Dry (%)",
          "Predicted Fill (%)",
          "Predicted Load (Tonnes)",
          "Priority Tier",
          "Recommended Action",
          "Last Cleared",
        ]
      : [
          "Bin ID",
          "Zone Name",
          "Zone Category",
          "Waste Type",
          "Predicted Fill (%)",
          "Estimated Weight (kg)",
          "Priority Tier",
          "Recommended Action",
          "Last Cleared",
        ];

    const rows = sortedBins.map((b) =>
      (isBbmp
        ? [
            b.id,
            b.zoneName,
            b.subZoneLabel ?? "BBMP",
            b.zoneCategory,
            b.capacityValue,
            b.wasteBreakdown?.wetOrganicPct ?? 0,
            b.wasteBreakdown?.dryRecyclablePct ?? 0,
            b.predictedFillPct,
            b.predictedLoad,
            b.priorityTier,
            b.recommendedAction,
            b.lastClearedTime,
          ]
        : [
            b.id,
            b.zoneName,
            b.zoneCategory,
            b.wasteType,
            b.predictedFillPct,
            b.predictedLoad,
            b.priorityTier,
            b.recommendedAction,
            b.lastClearedTime,
          ]
      )
        .map(escapeCsv)
        .join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `smartbin-${scope}-dispatch-${settings.dayOfWeek.toLowerCase()}-${settings.shift.toLowerCase()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastMessage(
      `Exported ${sortedBins.length} prioritized ${
        isBbmp ? "BBMP ward" : "campus bin"
      } assignments to CSV.`
    );
  };

  const handleResetDemo = () => {
    setCampusBins(INITIAL_CAMPUS_BINS);
    setBbmpWards(INITIAL_BBMP_WARDS);
    setCampusRecords(HISTORICAL_COLLECTION_RECORDS);
    setBbmpRecords(BBMP_HISTORICAL_RECORDS);
    setSettings(DEFAULT_SIMULATION_SETTINGS);
    setSelectedBinIds([]);
    setIncludeMediumInRoute(false);
    setRouteActive(false);
    setFocusTrigger((n) => n + 1);
    setToastMessage("Telemetry, routes, and simulation reset to baseline.");
  };

  const hasCustomChanges =
    campusBins.some((b) => b.isClearedThisShift) ||
    bbmpWards.some((b) => b.isClearedThisShift) ||
    settings.shift !== DEFAULT_SIMULATION_SETTINGS.shift ||
    settings.dayOfWeek !== DEFAULT_SIMULATION_SETTINGS.dayOfWeek ||
    settings.footfallFactor !== DEFAULT_SIMULATION_SETTINGS.footfallFactor ||
    settings.weekendSurge !== DEFAULT_SIMULATION_SETTINGS.weekendSurge ||
    settings.campusFestMode !== DEFAULT_SIMULATION_SETTINGS.campusFestMode ||
    routeActive;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky SaaS Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 py-3.5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-sm">
                <Recycle className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                    SmartBin Analytics
                  </h1>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {isBbmp
                      ? "BBMP Bengaluru (Municipal)"
                      : "BMSIT Yelahanka (Micro)"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Predictive Waste Collection &amp; Route Optimization System
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Scope Switcher */}
              <div
                role="group"
                aria-label="Deployment Scope Switcher"
                className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchScope("campus")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition",
                    !isBbmp
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  <GraduationCap className="h-3.5 w-3.5 text-emerald-600" />
                  <span>BMSIT Campus</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchScope("bbmp")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition",
                    isBbmp
                      ? "bg-slate-900 text-white shadow-sm dark:bg-emerald-600"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  <Building2 className="h-3.5 w-3.5 text-sky-400" />
                  <span>BBMP Bengaluru City</span>
                </button>
              </div>

              {/* View Switcher */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setActiveView("operations")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    activeView === "operations"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Operations</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView("diagnostics")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    activeView === "diagnostics"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  <Cpu className="h-3.5 w-3.5 text-purple-600" />
                  <span>ML Model Diagnostics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView("history")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    activeView === "history"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  <History className="h-3.5 w-3.5 text-sky-600" />
                  <span>Logs</span>
                </button>
              </div>

              {hasCustomChanges && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label="Toggle color theme"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-slate-600" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top KPI Ribbon */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* KPI 1 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {isBbmp ? "Total Wards Monitored" : "Total Monitored Bins"}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Trash2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
              {kpiMetrics.totalCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isBbmp
                ? "10 Key BBMP Ward Transfer Points across Bengaluru"
                : "Across 6 active BMSIT campus zones"}
            </p>
          </div>

          {/* KPI 2 */}
          <div
            className={cn(
              "rounded-2xl border p-4 shadow-sm",
              kpiMetrics.highCount > 0
                ? "border-red-200 bg-red-50/40 dark:border-red-900/50 dark:bg-red-950/20"
                : "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isBbmp
                  ? "Critical Overload Points"
                  : "Immediate Collection Needed"}
              </span>
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg",
                  kpiMetrics.highCount > 0
                    ? "bg-red-500/15 text-red-600 dark:text-red-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                )}
              >
                {kpiMetrics.highCount > 0 ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
              </span>
            </div>
            <p
              className={cn(
                "mt-2 text-3xl font-extrabold",
                kpiMetrics.highCount > 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400"
              )}
            >
              {kpiMetrics.highCount}{" "}
              <span className="text-sm font-bold">
                {isBbmp
                  ? kpiMetrics.highCount === 1
                    ? "Ward"
                    : "Wards"
                  : kpiMetrics.highCount === 1
                  ? "Bin"
                  : "Bins"}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              High Priority (&ge;80% fill) • {kpiMetrics.mediumCount} Medium •{" "}
              {kpiMetrics.lowCount} Low
            </p>
          </div>

          {/* KPI 3 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {isBbmp
                  ? "Average Ward Fill Level"
                  : "Average Predicted Fill Level"}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Gauge className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
              {kpiMetrics.avgFill}%
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {kpiMetrics.totalLoad} {isBbmp ? "Tonnes" : "kg"} projected active
              load
            </p>
          </div>

          {/* KPI 4 */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                {isBbmp
                  ? "Est. Daily Diesel & CO₂ Savings"
                  : "Daily Fuel & CO₂ Savings"}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Leaf className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-3xl font-extrabold text-emerald-700 dark:text-emerald-300">
              {isBbmp
                ? `${kpiMetrics.fuelSavedLiters} L`
                : `${kpiMetrics.savingsPct}%`}
            </p>
            <p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-400/80">
              {isBbmp
                ? `${kpiMetrics.co2SavedKg} kg (${kpiMetrics.co2SavedTonnes} t) CO₂ cut by skipping <50% wards`
                : `~${kpiMetrics.co2SavedKg} kg CO₂ cut by skipping low-fill bins`}
            </p>
          </div>
        </section>

        {/* Predictive Forecast Simulator & Primary Action Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-sky-600" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  {isBbmp
                    ? "BBMP Municipal Forecast & Surge Simulator"
                    : "Live Predictive Forecast Simulator"}
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isBbmp
                  ? "Adjust shift, day of week, urban activity, or city surge modes to predict ward transfer saturation in real time."
                  : "Adjust shift, day, campus footfall, or event surge scenarios to watch bin fill predictions and priority tiers adapt in real time."}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateRoute}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <Route className="h-4 w-4" />
              <span>Optimize Collection Route</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 md:grid-cols-2 xl:grid-cols-4">
            {/* Shift Selector */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>Collection Shift</span>
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                {SHIFTS.map((shift) => (
                  <button
                    key={shift}
                    type="button"
                    onClick={() => setSettings((s) => ({ ...s, shift }))}
                    className={cn(
                      "rounded-lg py-1.5 text-xs font-bold transition",
                      settings.shift === shift
                        ? "bg-slate-900 text-white shadow-sm dark:bg-emerald-600"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    )}
                  >
                    {shift}
                  </button>
                ))}
              </div>
            </div>

            {/* Day of Week Selector */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Day of Week</span>
              </label>
              <div className="grid grid-cols-7 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        dayOfWeek: day,
                        weekendSurge:
                          day === "Sat" || day === "Sun"
                            ? true
                            : s.weekendSurge,
                      }))
                    }
                    className={cn(
                      "rounded-lg py-1.5 text-[11px] font-bold transition",
                      settings.dayOfWeek === day
                        ? "bg-slate-900 text-white shadow-sm dark:bg-emerald-600"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    )}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Activity / Footfall Multiplier Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {isBbmp ? "Urban Activity Factor" : "Campus Footfall Factor"}
                  </span>
                </span>
                <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  {Math.round(settings.footfallFactor * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={settings.footfallFactor}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    footfallFactor: parseFloat(e.target.value),
                  }))
                }
                aria-label="Activity Factor"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-sky-600 dark:bg-slate-800"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>50% (Quiet)</span>
                <span>100% (Normal)</span>
                <span>200% (Peak)</span>
              </div>
            </div>

            {/* Scenario Surge Toggles */}
            <div className="space-y-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Flame className="h-3.5 w-3.5 text-slate-400" />
                <span>Event &amp; Surge Scenarios</span>
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      weekendSurge: !s.weekendSurge,
                    }))
                  }
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition",
                    settings.weekendSurge
                      ? "border-amber-500 bg-amber-500 text-slate-950 shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  )}
                >
                  <span>Weekend Surge</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      campusFestMode: !s.campusFestMode,
                    }))
                  }
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition",
                    settings.campusFestMode
                      ? "border-rose-600 bg-rose-600 text-white shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                  )}
                >
                  <PartyPopper className="h-3.5 w-3.5" />
                  <span>{isBbmp ? "City Festival" : "Campus Fest"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {activeView === "operations" && (
          <>
            {/* Interactive Map & Dynamic Route Optimization */}
            <div ref={mapSectionRef}>
              <MapAndRouteSection
                scope={scope}
                center={activeCenter}
                defaultZoom={activeZoom}
                depot={activeDepot}
                bins={predictedBins}
                optimizedRoute={activeRoute}
                includeMediumInRoute={includeMediumInRoute}
                onToggleIncludeMedium={setIncludeMediumInRoute}
                selectedBinIds={selectedBinIds}
                onGenerateRoute={handleGenerateRoute}
                onClearRoute={() => setRouteActive(false)}
                onMarkCollected={handleMarkCollected}
                focusTrigger={focusTrigger}
                onRecenterMap={() => setFocusTrigger((n) => n + 1)}
              />
            </div>

            {/* 24-Hour Accumulation Chart */}
            <AccumulationChart
              scope={scope}
              data={hourlyForecast}
              seriesConfigs={activeChartSeries}
              weekendSurge={settings.weekendSurge}
              campusFestMode={settings.campusFestMode}
            />

            {/* Tabular Dispatch Schedule */}
            <DispatchTable
              scope={scope}
              bins={predictedBins}
              selectedBinIds={selectedBinIds}
              onToggleSelectBin={handleToggleSelectBin}
              onMarkCollected={handleMarkCollected}
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {activeView === "diagnostics" && <MlDiagnosticsView />}

        {activeView === "history" && (
          <HistoricalLogsPanel
            scope={scope}
            records={activeRecords}
            predictedBins={predictedBins}
          />
        )}
      </main>

      {/* Real-Time Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
