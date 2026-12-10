export type AppScope = "campus" | "bbmp";

export type UserRole = "supervisor" | "driver" | "hotel";

export type PriorityTier = "High" | "Medium" | "Low";

export type ShiftType = "Morning" | "Afternoon" | "Evening";

export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export type ZoneCategory =
  | "Campus Canteen"
  | "Main Academic Block"
  | "Student Hostels - Block A & B"
  | "Central Library"
  | "Administrative Block"
  | "Sports Complex & Ground"
  | "North & Transit Corridor"
  | "Wholesale & Traditional Markets"
  | "F&B & Commercial Hubs"
  | "Industrial & Tech Corridor"
  | "Residential & Mixed Wards";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CampusDepot {
  id: string;
  name: string;
  subtitle: string;
  location: GeoPoint;
}

export interface WasteBreakdown {
  wetOrganicPct: number;
  dryRecyclablePct: number;
}

export interface BinLagStats {
  lag1hFillPct: number;
  lag3hFillPct: number;
  lag24hAvgFillPct: number;
  rolling7dAvgLoad: number; // kg in campus mode, Tonnes in BBMP mode
}

export interface CampusBin {
  id: string;
  scope: AppScope;
  zoneName: string;
  zoneCategory: ZoneCategory;
  subZoneLabel?: string; // e.g., "North Zone", "East Zone", "South Zone"
  wasteType: string;
  capacityValue: number; // kg in campus mode, TPD in BBMP mode
  capacityUnit: "kg" | "TPD";
  loadUnit: "kg" | "T";
  wasteBreakdown?: WasteBreakdown;
  currentFillPct: number; // 0 - 100
  baseHourlyRatePct: number;
  lastClearedTime: string;
  location: GeoPoint;
  lagStats: BinLagStats;
  isClearedThisShift?: boolean;
  forcedPriorityFillPct?: number;
  hasPickupNotice?: boolean;
}

export interface SimulationSettings {
  shift: ShiftType;
  dayOfWeek: DayOfWeek;
  footfallFactor: number; // 0.5 to 2.0 (1.0 = normal 100%)
  weekendSurge: boolean;
  campusFestMode: boolean; // Campus Fest in campus mode, City Festival Rush in BBMP mode
}

export interface FeatureContribution {
  feature: string;
  impactPct: number;
  detail: string;
}

export interface PredictedBin extends CampusBin {
  predictedFillPct: number;
  predictedLoad: number; // kg in campus mode, Tonnes (T) in BBMP mode
  priorityTier: PriorityTier;
  priorityLabel: string;
  recommendedAction: string;
  hoursUntilFull: string;
  confidencePct: number;
  featureContributions: FeatureContribution[];
}

export interface HistoricalCollectionRecord {
  recordId: string;
  scope: AppScope;
  binId: string;
  zoneName: string;
  zoneCategory: ZoneCategory;
  timestamp: string;
  dayOfWeek: DayOfWeek;
  shift: ShiftType;
  recordedLoad: number;
  loadUnit: "kg" | "T";
  fillPctAtCollection: number;
  lag24hAvgFillPct: number;
  rolling7dAvgLoad: number;
}

export interface RouteStop {
  stepNumber: number;
  id: string;
  label: string;
  zoneCategory: ZoneCategory | "Waste Handling Depot";
  isDepot: boolean;
  location: GeoPoint;
  legDistanceKm: number;
  cumulativeDistanceKm: number;
  bearingDeg: number;
  predictedFillPct?: number;
  predictedLoad?: number;
  loadUnit?: "kg" | "T";
  priorityTier?: PriorityTier;
}

export interface OptimizedRouteResult {
  scope: AppScope;
  stops: RouteStop[];
  servicedBinsCount: number;
  skippedBinsCount: number;
  totalBinsCount: number;
  optimizedDistanceKm: number;
  baselineDistanceKm: number;
  distanceSavedKm: number;
  distanceSavedPct: number;
  fuelSavedLiters: number;
  fuelSavedPct: number;
  co2SavedKg: number;
  co2SavedTonnes: number;
  co2SavedPct: number;
  estimatedDurationMins: number;
}

export interface HourlyChartPoint {
  hourLabel: string;
  hour: number;
  [seriesKey: string]: number | string;
}

export interface ChartSeriesConfig {
  key: ZoneCategory;
  label: string;
  color: string;
}

export interface BulkEstablishment {
  id: string;
  name: string;
  linkedNodeId: string;
  linkedScope: AppScope;
  wardOrZoneLabel: string;
  categoryLabel: string;
}

export interface PickupNotice {
  id: string;
  establishmentId: string;
  establishmentName: string;
  linkedNodeId: string;
  wardOrZone: string;
  reportedFillPct: number;
  timestamp: string;
}

export type DriverStopStatus = "pending" | "collected" | "flagged";

export interface DispatchedDriverRoute {
  dispatchId: string;
  vehicleId: string;
  scope: AppScope;
  dispatchedAt: string;
  route: OptimizedRouteResult;
  stopStatuses: Record<string, DriverStopStatus>;
}

export interface SupervisorAlert {
  id: string;
  establishmentName: string;
  linkedNodeId: string;
  wardOrZone: string;
  reportedFillPct: number;
  timestamp: string;
  read: boolean;
}

export type ViolationType = "Unreported Overflow" | "False Pickup Alert";

export type FineStatus = "Unpaid" | "Paid";

export interface ComplianceFineRecord {
  id: string;
  establishmentName: string;
  linkedNodeId: string;
  wardOrZone: string;
  violationType: ViolationType;
  reason: string;
  fineAmountInr: number;
  timestamp: string;
  status: FineStatus;
}
