export type PriorityTier = "High" | "Medium" | "Low";

export type ShiftType = "Morning" | "Afternoon" | "Evening";

export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export type ZoneCategory =
  | "Campus Canteen"
  | "Main Academic Block"
  | "Student Hostels - Block A & B"
  | "Central Library"
  | "Administrative Block"
  | "Sports Complex & Ground";

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CampusDepot {
  id: string;
  name: string;
  location: GeoPoint;
}

export interface BinLagStats {
  lag1hFillPct: number;
  lag3hFillPct: number;
  lag24hAvgFillPct: number;
  rolling7dAvgKg: number;
}

export interface CampusBin {
  id: string;
  zoneName: string;
  zoneCategory: ZoneCategory;
  wasteType: string;
  capacityKg: number;
  currentFillPct: number; // 0 - 100
  baseHourlyRatePct: number;
  lastClearedTime: string;
  location: GeoPoint;
  lagStats: BinLagStats;
  isClearedThisShift?: boolean;
}

export interface SimulationSettings {
  shift: ShiftType;
  dayOfWeek: DayOfWeek;
  footfallFactor: number; // 0.5 to 2.0 (1.0 = normal 100%)
  weekendSurge: boolean;
  campusFestMode: boolean;
}

export interface FeatureContribution {
  feature: string;
  impactPct: number;
  detail: string;
}

export interface PredictedBin extends CampusBin {
  predictedFillPct: number;
  predictedWeightKg: number;
  priorityTier: PriorityTier;
  priorityLabel: string;
  recommendedAction: string;
  hoursUntilFull: string;
  confidencePct: number;
  featureContributions: FeatureContribution[];
}

export interface HistoricalCollectionRecord {
  recordId: string;
  binId: string;
  zoneName: string;
  zoneCategory: ZoneCategory;
  timestamp: string;
  dayOfWeek: DayOfWeek;
  shift: ShiftType;
  recordedWeightKg: number;
  fillPctAtCollection: number;
  lag24hAvgFillPct: number;
  rolling7dAvgKg: number;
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
  predictedWeightKg?: number;
  priorityTier?: PriorityTier;
}

export interface OptimizedRouteResult {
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
  co2SavedPct: number;
  estimatedDurationMins: number;
}

export interface HourlyZoneForecast {
  hourLabel: string;
  hour: number;
  "Campus Canteen": number;
  "Main Academic Block": number;
  "Student Hostels - Block A & B": number;
  "Central Library": number;
  "Administrative Block": number;
  "Sports Complex & Ground": number;
}
