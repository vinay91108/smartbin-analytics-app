"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BellRing,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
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
  Store,
  Sun,
  Trash2,
  Truck,
  Users,
  X,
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
  BULK_ESTABLISHMENTS,
  DRIVER_VEHICLE_ID,
  INITIAL_COMPLIANCE_RECORDS,
  formatInr,
} from "@/lib/establishments";
import {
  generate24HourZoneForecast,
  predictAllBins,
} from "@/lib/predictor";
import { optimizeCollectionRoute } from "@/lib/route-optimizer";
import {
  AppScope,
  CampusBin,
  ComplianceFineRecord,
  DayOfWeek,
  DispatchedDriverRoute,
  HistoricalCollectionRecord,
  OptimizedRouteResult,
  PickupNotice,
  PredictedBin,
  ShiftType,
  SimulationSettings,
  SupervisorAlert,
  UserRole,
} from "@/types/smartbin";
import { cn } from "@/lib/utils";
import { MapAndRouteSection } from "./MapAndRouteSection";
import { AccumulationChart } from "./AccumulationChart";
import { DispatchTable } from "./DispatchTable";
import { HistoricalLogsPanel } from "./HistoricalLogsPanel";
import { MlDiagnosticsView } from "./MlDiagnosticsView";
import { DriverPortalView } from "./DriverPortalView";
import { HotelPortalView } from "./HotelPortalView";

type SupervisorSubView = "operations" | "diagnostics" | "history";

const STORAGE_KEY = "smartbin-analytics-portal-state-v1";
const DAYS: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS: ShiftType[] = ["Morning", "Afternoon", "Evening"];

interface PersistedPortalState {
  scope: AppScope;
  campusBins: CampusBin[];
  bbmpWards: CampusBin[];
  campusRecords: HistoricalCollectionRecord[];
  bbmpRecords: HistoricalCollectionRecord[];
  settings: SimulationSettings;
  dispatchedDriverRoute: DispatchedDriverRoute | null;
  supervisorAlerts: SupervisorAlert[];
  pickupNotices: PickupNotice[];
  complianceRecords: ComplianceFineRecord[];
  collectedTodayCount: number;
}

function formatNowTimestamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")} ${String(
    now.getHours()
  ).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function SmartBinDashboard() {
  const [role, setRole] = useState<UserRole>("supervisor");
  const [scope, setScope] = useState<AppScope>("bbmp");
  const [supervisorView, setSupervisorView] =
    useState<SupervisorSubView>("operations");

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

  // Multi-portal workflow state
  const [dispatchedDriverRoute, setDispatchedDriverRoute] =
    useState<DispatchedDriverRoute | null>(null);
  const [supervisorAlerts, setSupervisorAlerts] = useState<SupervisorAlert[]>(
    []
  );
  const [pickupNotices, setPickupNotices] = useState<PickupNotice[]>([]);
  const [complianceRecords, setComplianceRecords] = useState<
    ComplianceFineRecord[]
  >(INITIAL_COMPLIANCE_RECORDS);
  const [collectedTodayCount, setCollectedTodayCount] = useState<number>(0);
  const [hasHydrated, setHasHydrated] = useState(false);

  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const isBbmp = scope === "bbmp";

  // Hydrate persisted state from localStorage safely after client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedPortalState>;
        if (parsed.scope === "campus" || parsed.scope === "bbmp") {
          setScope(parsed.scope);
        }
        if (Array.isArray(parsed.campusBins) && parsed.campusBins.length > 0) {
          setCampusBins(parsed.campusBins);
        }
        if (Array.isArray(parsed.bbmpWards) && parsed.bbmpWards.length > 0) {
          setBbmpWards(parsed.bbmpWards);
        }
        if (Array.isArray(parsed.campusRecords)) {
          setCampusRecords(parsed.campusRecords);
        }
        if (Array.isArray(parsed.bbmpRecords)) {
          setBbmpRecords(parsed.bbmpRecords);
        }
        if (parsed.settings) {
          setSettings(parsed.settings);
        }
        if (parsed.dispatchedDriverRoute !== undefined) {
          setDispatchedDriverRoute(parsed.dispatchedDriverRoute);
        }
        if (Array.isArray(parsed.supervisorAlerts)) {
          setSupervisorAlerts(parsed.supervisorAlerts);
        }
        if (Array.isArray(parsed.pickupNotices)) {
          setPickupNotices(parsed.pickupNotices);
        }
        if (Array.isArray(parsed.complianceRecords)) {
          setComplianceRecords(parsed.complianceRecords);
        }
        if (typeof parsed.collectedTodayCount === "number") {
          setCollectedTodayCount(parsed.collectedTodayCount);
        }
      }
    } catch {
      // Ignore malformed localStorage state and fall back to defaults
    } finally {
      setHasHydrated(true);
    }
  }, []);

  // Persist workflow state to localStorage whenever state updates
  useEffect(() => {
    if (!hasHydrated) return;
    try {
      const stateToSave: PersistedPortalState = {
        scope,
        campusBins,
        bbmpWards,
        campusRecords,
        bbmpRecords,
        settings,
        dispatchedDriverRoute,
        supervisorAlerts,
        pickupNotices,
        complianceRecords,
        collectedTodayCount,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    hasHydrated,
    scope,
    campusBins,
    bbmpWards,
    campusRecords,
    bbmpRecords,
    settings,
    dispatchedDriverRoute,
    supervisorAlerts,
    pickupNotices,
    complianceRecords,
    collectedTodayCount,
  ]);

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
    const timer = setTimeout(() => setToastMessage(null), 3800);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const predictedCampusBins = useMemo(
    () => predictAllBins(campusBins, settings),
    [campusBins, settings]
  );

  const predictedBbmpWards = useMemo(
    () => predictAllBins(bbmpWards, settings),
    [bbmpWards, settings]
  );

  const predictedBins = isBbmp ? predictedBbmpWards : predictedCampusBins;
  const activeRecords = isBbmp ? bbmpRecords : campusRecords;
  const activeDepot = isBbmp ? BBMP_DEPOT : CAMPUS_DEPOT;
  const activeCenter = isBbmp ? BBMP_CENTER : BMSIT_CENTER;
  const activeZoom = isBbmp ? 11 : 17;
  const activeChartSeries = isBbmp ? BBMP_CHART_SERIES : CAMPUS_CHART_SERIES;

  const hourlyForecast = useMemo(
    () => generate24HourZoneForecast(scope, settings),
    [scope, settings]
  );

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

  const unreadAlertsCount = useMemo(
    () => supervisorAlerts.filter((a) => !a.read).length,
    [supervisorAlerts]
  );

  const unpaidFinesCount = useMemo(
    () => complianceRecords.filter((r) => r.status === "Unpaid").length,
    [complianceRecords]
  );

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
    const allPredicted = [...predictedBbmpWards, ...predictedCampusBins];
    const targetPredicted = allPredicted.find((b) => b.id === binId);
    if (!targetPredicted || targetPredicted.predictedFillPct === 0) return;

    const targetIsBbmp = targetPredicted.scope === "bbmp";
    const timestamp = formatNowTimestamp();

    const newRecord: HistoricalCollectionRecord = {
      recordId: `${targetIsBbmp ? "BBMP" : "LOG"}-${
        (targetIsBbmp ? 8825 : 1049) +
        (targetIsBbmp ? bbmpRecords.length : campusRecords.length)
      }`,
      scope: targetPredicted.scope,
      binId: targetPredicted.id,
      zoneName: targetPredicted.zoneName,
      zoneCategory: targetPredicted.zoneCategory,
      timestamp,
      dayOfWeek: settings.dayOfWeek,
      shift: settings.shift,
      recordedLoad: targetPredicted.predictedLoad,
      loadUnit: targetPredicted.loadUnit,
      fillPctAtCollection: targetPredicted.predictedFillPct,
      lag24hAvgFillPct: targetPredicted.lagStats.lag24hAvgFillPct,
      rolling7dAvgLoad: targetPredicted.lagStats.rolling7dAvgLoad,
    };

    const clearNodeFn = (prev: CampusBin[]) =>
      prev.map((bin) =>
        bin.id === binId
          ? {
              ...bin,
              currentFillPct: 0,
              isClearedThisShift: true,
              forcedPriorityFillPct: undefined,
              hasPickupNotice: false,
              lastClearedTime: "Just now (0%)",
            }
          : bin
      );

    if (targetIsBbmp) {
      setBbmpRecords((prev) => [newRecord, ...prev]);
      setBbmpWards(clearNodeFn);
    } else {
      setCampusRecords((prev) => [newRecord, ...prev]);
      setCampusBins(clearNodeFn);
    }

    setCollectedTodayCount((c) => c + 1);
    setSelectedBinIds((prev) => prev.filter((id) => id !== binId));

    // Sync driver stop status if currently in dispatched manifest
    setDispatchedDriverRoute((prev) => {
      if (!prev || !(binId in prev.stopStatuses)) return prev;
      return {
        ...prev,
        stopStatuses: {
          ...prev.stopStatuses,
          [binId]: "collected",
        },
      };
    });

    setToastMessage(
      `${targetPredicted.zoneName} (${targetPredicted.id}) collected — fill reset to 0% (Low/Green).`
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

  const handleSendRouteToDriver = () => {
    const routeToDispatch = activeRoute ?? computedRoute;
    if (routeToDispatch.servicedBinsCount === 0) {
      setToastMessage("No overloaded stops to dispatch to driver.");
      return;
    }

    const stopStatuses: DispatchedDriverRoute["stopStatuses"] = {};
    routeToDispatch.stops.forEach((s) => {
      if (!s.isDepot) {
        stopStatuses[s.id] = "pending";
      }
    });

    const newDispatch: DispatchedDriverRoute = {
      dispatchId: `DISP-${String(101 + collectedTodayCount)}`,
      vehicleId: DRIVER_VEHICLE_ID,
      scope,
      dispatchedAt: formatNowTimestamp(),
      route: routeToDispatch,
      stopStatuses,
    };

    setDispatchedDriverRoute(newDispatch);
    setToastMessage(
      `Route notification sent to Driver (${DRIVER_VEHICLE_ID}) via Push/WhatsApp — ${routeToDispatch.servicedBinsCount} stops queued.`
    );
  };

  const handleDriverFlagFalseReport = (stopId: string) => {
    const allPredicted = [...predictedBbmpWards, ...predictedCampusBins];
    const targetNode = allPredicted.find((b) => b.id === stopId);
    const linkedEstablishment = BULK_ESTABLISHMENTS.find(
      (e) => e.linkedNodeId === stopId
    );
    const establishmentName =
      linkedEstablishment?.name ??
      (targetNode
        ? `${targetNode.zoneName} Commercial Cluster`
        : `Node ${stopId}`);
    const wardOrZone =
      linkedEstablishment?.wardOrZoneLabel ?? targetNode?.zoneName ?? stopId;

    const newFine: ComplianceFineRecord = {
      id: `FINE-${2042 + complianceRecords.length}`,
      establishmentName,
      linkedNodeId: stopId,
      wardOrZone,
      violationType: "False Pickup Alert",
      reason:
        "Driver inspection verified bin fill <40% after commercial pickup request",
      fineAmountInr: 2500,
      timestamp: formatNowTimestamp(),
      status: "Unpaid",
    };

    setComplianceRecords((prev) => [newFine, ...prev]);
    setDispatchedDriverRoute((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        stopStatuses: {
          ...prev.stopStatuses,
          [stopId]: "flagged",
        },
      };
    });

    setToastMessage(
      `False Report flagged for ${establishmentName} — ₹2,500 fine logged automatically.`
    );
  };

  const handleSubmitPickupNotice = (
    establishmentId: string,
    estimatedFillPct: number
  ) => {
    const establishment = BULK_ESTABLISHMENTS.find(
      (e) => e.id === establishmentId
    );
    if (!establishment) return;

    const boostedFill = Math.max(85, Math.min(100, estimatedFillPct));
    const timestamp = formatNowTimestamp();

    const boostFn = (prev: CampusBin[]) =>
      prev.map((bin) =>
        bin.id === establishment.linkedNodeId
          ? {
              ...bin,
              isClearedThisShift: false,
              currentFillPct: Math.max(bin.currentFillPct, boostedFill),
              forcedPriorityFillPct: boostedFill,
              hasPickupNotice: true,
            }
          : bin
      );

    if (establishment.linkedScope === "bbmp") {
      setBbmpWards(boostFn);
    } else {
      setCampusBins(boostFn);
    }

    const newNotice: PickupNotice = {
      id: `NTC-${101 + pickupNotices.length}`,
      establishmentId: establishment.id,
      establishmentName: establishment.name,
      linkedNodeId: establishment.linkedNodeId,
      wardOrZone: establishment.wardOrZoneLabel,
      reportedFillPct: estimatedFillPct,
      timestamp,
    };

    const newAlert: SupervisorAlert = {
      id: `ALT-${101 + supervisorAlerts.length}`,
      establishmentName: establishment.name,
      linkedNodeId: establishment.linkedNodeId,
      wardOrZone: establishment.wardOrZoneLabel,
      reportedFillPct: boostedFill,
      timestamp,
      read: false,
    };

    setPickupNotices((prev) => [newNotice, ...prev]);
    setSupervisorAlerts((prev) => [newAlert, ...prev]);
    setToastMessage(
      `Pickup notice submitted for ${establishment.name} — ${establishment.linkedNodeId} boosted to High Priority (${boostedFill}%) on Supervisor Map.`
    );
  };

  const handleRunComplianceAudit = () => {
    const allPredicted = [...predictedBbmpWards, ...predictedCampusBins];
    const timestamp = formatNowTimestamp();
    const newFines: ComplianceFineRecord[] = [];

    BULK_ESTABLISHMENTS.forEach((est) => {
      const node = allPredicted.find((b) => b.id === est.linkedNodeId);
      if (!node) return;
      if (node.predictedFillPct >= 85 && !node.hasPickupNotice) {
        const alreadyHasUnpaidAudit = complianceRecords.some(
          (r) =>
            r.linkedNodeId === est.linkedNodeId &&
            r.violationType === "Unreported Overflow" &&
            r.status === "Unpaid"
        );
        if (!alreadyHasUnpaidAudit) {
          newFines.push({
            id: `FINE-${2045 + complianceRecords.length + newFines.length}`,
            establishmentName: est.name,
            linkedNodeId: est.linkedNodeId,
            wardOrZone: est.wardOrZoneLabel,
            violationType: "Unreported Overflow",
            reason: `Failure to Notify Overflow (${node.predictedFillPct}% fill detected without advance notice)`,
            fineAmountInr: 5000,
            timestamp,
            status: "Unpaid",
          });
        }
      }
    });

    if (newFines.length === 0) {
      setToastMessage(
        "Compliance Audit complete: No new unreported ≥85% overflow violations found."
      );
      return;
    }

    setComplianceRecords((prev) => [...newFines, ...prev]);
    setToastMessage(
      `Compliance Audit complete: ${newFines.length} establishment(s) fined ₹5,000 each (${formatInr(
        newFines.length * 5000
      )} total).`
    );
  };

  const handleToggleFineStatus = (fineId: string) => {
    setComplianceRecords((prev) =>
      prev.map((rec) =>
        rec.id === fineId
          ? { ...rec, status: rec.status === "Paid" ? "Unpaid" : "Paid" }
          : rec
      )
    );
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
    setDispatchedDriverRoute(null);
    setSupervisorAlerts([]);
    setPickupNotices([]);
    setComplianceRecords(INITIAL_COMPLIANCE_RECORDS);
    setCollectedTodayCount(0);
    setFocusTrigger((n) => n + 1);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setToastMessage("All portals, routes, fines, and telemetry reset to baseline.");
  };

  const hasCustomChanges =
    campusBins.some((b) => b.isClearedThisShift || b.hasPickupNotice) ||
    bbmpWards.some((b) => b.isClearedThisShift || b.hasPickupNotice) ||
    settings.shift !== DEFAULT_SIMULATION_SETTINGS.shift ||
    settings.dayOfWeek !== DEFAULT_SIMULATION_SETTINGS.dayOfWeek ||
    settings.footfallFactor !== DEFAULT_SIMULATION_SETTINGS.footfallFactor ||
    settings.weekendSurge !== DEFAULT_SIMULATION_SETTINGS.weekendSurge ||
    settings.campusFestMode !== DEFAULT_SIMULATION_SETTINGS.campusFestMode ||
    routeActive ||
    dispatchedDriverRoute !== null ||
    pickupNotices.length > 0 ||
    collectedTodayCount > 0 ||
    complianceRecords.length !== INITIAL_COMPLIANCE_RECORDS.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky SaaS Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top Row: Brand + Scope Switcher + Utility Controls */}
          <div className="flex flex-col gap-3 py-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-sm">
                <Recycle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                    SmartBin Analytics
                  </h1>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {isBbmp
                      ? "BBMP Bengaluru (Municipal)"
                      : "BMSIT Yelahanka (Micro)"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Predictive Waste Collection, Driver Dispatch &amp; Compliance System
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

              {/* ML Model Diagnostics quick trigger */}
              <button
                type="button"
                onClick={() => {
                  setRole("supervisor");
                  setSupervisorView("diagnostics");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition",
                  role === "supervisor" && supervisorView === "diagnostics"
                    ? "border-purple-500 bg-purple-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                )}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>ML Model Diagnostics</span>
              </button>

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

          {/* Second Row: Role-Based Multi-Portal Switcher */}
          <div className="flex flex-col gap-2 border-t border-slate-100 py-2.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="Portal Role Switcher"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => {
                  setRole("supervisor");
                  setSupervisorAlerts((prev) =>
                    prev.map((a) => ({ ...a, read: true }))
                  );
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                  role === "supervisor"
                    ? "bg-slate-900 text-white shadow-sm dark:bg-emerald-600"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>1. Supervisor Dashboard</span>
                {unreadAlertsCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setRole("driver")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                  role === "driver"
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                <Truck className="h-3.5 w-3.5" />
                <span>2. Pickup Driver App</span>
                {dispatchedDriverRoute && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    Active
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setRole("hotel")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition",
                  role === "hotel"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                <Store className="h-3.5 w-3.5" />
                <span>3. Hotel / Bulk Generator Portal</span>
                {unpaidFinesCount > 0 && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:text-amber-300">
                    {unpaidFinesCount} Unpaid
                  </span>
                )}
              </button>
            </nav>

            {/* Supervisor Sub-Tabs when in Supervisor Role */}
            {role === "supervisor" && (
              <div className="inline-flex w-fit rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setSupervisorView("operations")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                    supervisorView === "operations"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                  )}
                >
                  <LayoutDashboard className="h-3 w-3 text-emerald-600" />
                  <span>Operations</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSupervisorView("diagnostics")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                    supervisorView === "diagnostics"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                  )}
                >
                  <Cpu className="h-3 w-3 text-purple-600" />
                  <span>ML Diagnostics</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSupervisorView("history")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                    supervisorView === "history"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
                  )}
                >
                  <History className="h-3 w-3 text-sky-600" />
                  <span>Logs</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* ================= ROLE 1: SUPERVISOR DASHBOARD ================= */}
        {role === "supervisor" && (
          <>
            {/* Incoming Hotel / Bulk Generator Alerts Banner */}
            {supervisorAlerts.length > 0 && (
              <section className="rounded-2xl border border-rose-300 bg-rose-50/70 p-4 shadow-sm dark:border-rose-900/60 dark:bg-rose-950/30">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                      <p className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
                        Incoming Commercial Bulk Generator Pickup Alert (
                        {supervisorAlerts.length})
                      </p>
                      <p className="mt-0.5 text-xs text-rose-800 dark:text-rose-300">
                        Latest: <strong>{supervisorAlerts[0].establishmentName}</strong>{" "}
                        reported {supervisorAlerts[0].reportedFillPct}% fill at{" "}
                        {supervisorAlerts[0].wardOrZone} (
                        {supervisorAlerts[0].timestamp}) — Map node escalated to High Priority.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSupervisorAlerts([])}
                    className="inline-flex w-fit items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
                  >
                    <X className="h-3 w-3" />
                    <span>Clear Alerts</span>
                  </button>
                </div>
              </section>
            )}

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
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {kpiMetrics.totalCount}
                  </p>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    Collected Today: {collectedTodayCount}
                  </span>
                </div>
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

            {supervisorView === "operations" && (
              <>
                {/* Predictive Forecast Simulator & Primary Actions */}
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

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleRunComplianceAudit}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <ClipboardCheck className="h-4 w-4" />
                        <span>Run Compliance Audit</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGenerateRoute}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
                      >
                        <Route className="h-4 w-4" />
                        <span>Optimize Collection Route</span>
                      </button>
                    </div>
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
                            {isBbmp
                              ? "Urban Activity Factor"
                              : "Campus Footfall Factor"}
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

                {/* Interactive Map & Dynamic Route Optimization */}
                <div ref={mapSectionRef}>
                  <MapAndRouteSection
                    scope={scope}
                    center={activeCenter}
                    defaultZoom={activeZoom}
                    depot={activeDepot}
                    bins={predictedBins}
                    optimizedRoute={activeRoute}
                    dispatchedDriverRoute={dispatchedDriverRoute}
                    includeMediumInRoute={includeMediumInRoute}
                    onToggleIncludeMedium={setIncludeMediumInRoute}
                    selectedBinIds={selectedBinIds}
                    onGenerateRoute={handleGenerateRoute}
                    onSendRouteToDriver={handleSendRouteToDriver}
                    onOpenDriverPortal={() => setRole("driver")}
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

            {supervisorView === "diagnostics" && <MlDiagnosticsView />}

            {supervisorView === "history" && (
              <HistoricalLogsPanel
                scope={scope}
                records={activeRecords}
                predictedBins={predictedBins}
              />
            )}
          </>
        )}

        {/* ================= ROLE 2: PICKUP DRIVER APP ================= */}
        {role === "driver" && (
          <DriverPortalView
            dispatchedRoute={dispatchedDriverRoute}
            allNodes={[...predictedBbmpWards, ...predictedCampusBins]}
            collectedTodayCount={collectedTodayCount}
            onDriverMarkCollected={handleMarkCollected}
            onDriverFlagFalseReport={handleDriverFlagFalseReport}
            onGoToSupervisor={() => {
              setRole("supervisor");
              setSupervisorView("operations");
            }}
          />
        )}

        {/* ================= ROLE 3: HOTEL / BULK GENERATOR PORTAL ================= */}
        {role === "hotel" && (
          <HotelPortalView
            complianceRecords={complianceRecords}
            pickupNotices={pickupNotices}
            onSubmitPickupNotice={handleSubmitPickupNotice}
            onRunComplianceAudit={handleRunComplianceAudit}
            onToggleFineStatus={handleToggleFineStatus}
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
