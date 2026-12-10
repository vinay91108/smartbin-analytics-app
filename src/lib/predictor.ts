import {
  AppScope,
  CampusBin,
  DayOfWeek,
  FeatureContribution,
  HourlyChartPoint,
  PredictedBin,
  PriorityTier,
  ShiftType,
  SimulationSettings,
  ZoneCategory,
} from "@/types/smartbin";
import { CAMPUS_ZONE_CATEGORIES } from "./campus-data";
import { BBMP_ZONE_CATEGORIES } from "./bbmp-data";

const SHIFT_ZONE_FACTORS: Record<ShiftType, Record<ZoneCategory, number>> = {
  Morning: {
    "Campus Canteen": 0.9,
    "Main Academic Block": 1.05,
    "Student Hostels - Block A & B": 1.25,
    "Central Library": 0.8,
    "Administrative Block": 1.05,
    "Sports Complex & Ground": 0.75,
    "Wholesale & Traditional Markets": 1.35,
    "F&B & Commercial Hubs": 0.85,
    "North & Transit Corridor": 1.1,
    "Industrial & Tech Corridor": 0.95,
    "Residential & Mixed Wards": 1.2,
  },
  Afternoon: {
    "Campus Canteen": 1.35,
    "Main Academic Block": 1.15,
    "Student Hostels - Block A & B": 0.95,
    "Central Library": 1.0,
    "Administrative Block": 1.1,
    "Sports Complex & Ground": 0.85,
    "Wholesale & Traditional Markets": 1.25,
    "F&B & Commercial Hubs": 1.05,
    "North & Transit Corridor": 1.0,
    "Industrial & Tech Corridor": 1.1,
    "Residential & Mixed Wards": 0.9,
  },
  Evening: {
    "Campus Canteen": 1.05,
    "Main Academic Block": 0.65,
    "Student Hostels - Block A & B": 1.35,
    "Central Library": 0.7,
    "Administrative Block": 0.55,
    "Sports Complex & Ground": 1.3,
    "Wholesale & Traditional Markets": 0.95,
    "F&B & Commercial Hubs": 1.45,
    "North & Transit Corridor": 1.15,
    "Industrial & Tech Corridor": 0.8,
    "Residential & Mixed Wards": 1.25,
  },
};

const WEEKEND_DAYS: DayOfWeek[] = ["Sat", "Sun"];

const ZONE_WEEKEND_MODIFIER: Record<ZoneCategory, number> = {
  "Campus Canteen": 0.85,
  "Main Academic Block": 0.35,
  "Student Hostels - Block A & B": 1.35,
  "Central Library": 0.45,
  "Administrative Block": 0.3,
  "Sports Complex & Ground": 2.35,
  "Wholesale & Traditional Markets": 1.2,
  "F&B & Commercial Hubs": 1.45,
  "North & Transit Corridor": 0.95,
  "Industrial & Tech Corridor": 0.4,
  "Residential & Mixed Wards": 1.35,
};

const ZONE_FEST_MODIFIER: Record<ZoneCategory, number> = {
  "Campus Canteen": 1.45,
  "Main Academic Block": 1.4,
  "Student Hostels - Block A & B": 1.2,
  "Central Library": 1.05,
  "Administrative Block": 1.15,
  "Sports Complex & Ground": 2.75,
  "Wholesale & Traditional Markets": 1.5,
  "F&B & Commercial Hubs": 1.45,
  "North & Transit Corridor": 1.25,
  "Industrial & Tech Corridor": 0.9,
  "Residential & Mixed Wards": 1.35,
};

export function getPriorityTier(fillPct: number): PriorityTier {
  if (fillPct >= 80) return "High";
  if (fillPct >= 50) return "Medium";
  return "Low";
}

export function getPriorityMeta(tier: PriorityTier): {
  label: string;
  action: string;
} {
  if (tier === "High") {
    return {
      label: "High Priority — Dispatch Required",
      action: "Dispatch immediately",
    };
  }
  if (tier === "Medium") {
    return {
      label: "Medium Priority — Monitor",
      action: "Monitor for next shift",
    };
  }
  return {
    label: "Low Priority — Defer",
    action: "Defer / Skip collection",
  };
}

function formatHoursUntilFull(
  predictedFillPct: number,
  effectiveHourlyRatePct: number
): string {
  if (predictedFillPct >= 95) return "Overflow risk (< 0.5 hrs)";
  if (predictedFillPct >= 80) return "1.0 – 2.0 hrs to overflow";
  const remaining = Math.max(0, 100 - predictedFillPct);
  const hours = remaining / Math.max(0.8, effectiveHourlyRatePct);
  if (hours > 24) return "24+ hrs remaining";
  return `${hours.toFixed(1)} hrs remaining`;
}

export function predictBinState(
  bin: CampusBin,
  settings: SimulationSettings
): PredictedBin {
  if (bin.isClearedThisShift || bin.currentFillPct === 0) {
    const meta = getPriorityMeta("Low");
    return {
      ...bin,
      currentFillPct: 0,
      predictedFillPct: 0,
      predictedLoad: 0,
      priorityTier: "Low",
      priorityLabel: meta.label,
      recommendedAction:
        bin.scope === "bbmp" ? "Cleared by compactor" : "Cleared this shift",
      hoursUntilFull: "24+ hrs remaining",
      confidencePct: 98,
      featureContributions: [
        {
          feature: "Shift Clearance Event",
          impactPct: 0,
          detail: "Transfer node emptied and verified at 0% capacity",
        },
      ],
    };
  }

  const isWeekend =
    settings.weekendSurge || WEEKEND_DAYS.includes(settings.dayOfWeek);
  const shiftFactor = SHIFT_ZONE_FACTORS[settings.shift][bin.zoneCategory];
  const dayModifier = isWeekend ? ZONE_WEEKEND_MODIFIER[bin.zoneCategory] : 1.0;
  const festModifier = settings.campusFestMode
    ? ZONE_FEST_MODIFIER[bin.zoneCategory]
    : 1.0;

  const lagVelocityPct = Math.max(
    1,
    (bin.currentFillPct - bin.lagStats.lag3hFillPct) / 3
  );
  const lagAnchorDelta =
    (bin.lagStats.lag24hAvgFillPct - bin.currentFillPct) * 0.16;

  const lookaheadHours = 2.4;
  const effectiveHourlyRate =
    (bin.baseHourlyRatePct * 0.65 + lagVelocityPct * 0.35) *
    shiftFactor *
    dayModifier *
    festModifier *
    settings.footfallFactor;

  const shiftDelta = effectiveHourlyRate * lookaheadHours;

  const rawPredicted =
    bin.currentFillPct * (isWeekend && dayModifier < 0.5 ? 0.85 : 1.0) +
    shiftDelta +
    Math.max(-4, lagAnchorDelta);

  const basePredictedPct = Math.min(100, Math.max(5, Math.round(rawPredicted)));
  const predictedFillPct =
    bin.forcedPriorityFillPct !== undefined
      ? Math.min(100, Math.max(85, basePredictedPct, bin.forcedPriorityFillPct))
      : basePredictedPct;
  const predictedLoad = Number(
    ((predictedFillPct / 100) * bin.capacityValue).toFixed(1)
  );
  const priorityTier = getPriorityTier(predictedFillPct);
  const meta = getPriorityMeta(priorityTier);

  const featureContributions: FeatureContribution[] = [
    {
      feature: "Current + Lag-3h Velocity",
      impactPct: Math.round(bin.currentFillPct),
      detail: `${bin.currentFillPct}% baseline (${lagVelocityPct.toFixed(1)}%/hr recent slope)`,
    },
    {
      feature: `${settings.shift} Shift & Zone Curve`,
      impactPct: Math.round(shiftDelta),
      detail: `${shiftFactor.toFixed(2)}x zone multiplier over ${lookaheadHours}h window`,
    },
    {
      feature:
        bin.scope === "bbmp"
          ? "Urban Activity & Surge Modifiers"
          : "Footfall & Event Modifiers",
      impactPct: Math.round(
        (settings.footfallFactor * dayModifier * festModifier - 1) * 20
      ),
      detail: `Activity ${Math.round(settings.footfallFactor * 100)}%${
        isWeekend ? " • Weekend Surge" : ""
      }${
        settings.campusFestMode
          ? bin.scope === "bbmp"
            ? " • Festival Rush"
            : " • Campus Fest"
          : ""
      }`,
    },
    {
      feature: "24h Historical Lag Mean",
      impactPct: Math.round(lagAnchorDelta),
      detail: `Prior 24h avg at ${bin.lagStats.lag24hAvgFillPct}% (${bin.lagStats.rolling7dAvgLoad} ${bin.loadUnit} 7d avg)`,
    },
  ];

  const confidencePct = settings.campusFestMode ? 89 : isWeekend ? 92 : 95;

  return {
    ...bin,
    predictedFillPct,
    predictedLoad,
    priorityTier,
    priorityLabel: meta.label,
    recommendedAction: meta.action,
    hoursUntilFull: formatHoursUntilFull(predictedFillPct, effectiveHourlyRate),
    confidencePct,
    featureContributions,
  };
}

export function predictAllBins(
  bins: CampusBin[],
  settings: SimulationSettings
): PredictedBin[] {
  return bins.map((bin) => predictBinState(bin, settings));
}

const BASE_HOURLY_CURVE: Record<ZoneCategory, number[]> = {
  "Campus Canteen": [
    12, 12, 13, 14, 16, 20, 28, 42, 56, 63, 70, 79, 91, 96, 88, 76, 72, 68, 74,
    81, 64, 42, 24, 15,
  ],
  "Main Academic Block": [
    18, 18, 18, 18, 19, 20, 22, 28, 38, 49, 57, 64, 68, 71, 69, 65, 58, 48, 36,
    28, 22, 20, 19, 18,
  ],
  "Student Hostels - Block A & B": [
    44, 45, 46, 46, 48, 52, 61, 74, 83, 76, 62, 54, 51, 53, 56, 60, 67, 75, 84,
    90, 92, 82, 64, 50,
  ],
  "Central Library": [
    14, 14, 14, 14, 14, 15, 16, 18, 22, 26, 31, 35, 38, 40, 42, 41, 39, 36, 30,
    24, 19, 16, 15, 14,
  ],
  "Administrative Block": [
    16, 16, 16, 16, 16, 17, 18, 21, 27, 34, 40, 45, 49, 51, 50, 47, 42, 33, 24,
    20, 18, 17, 16, 16,
  ],
  "Sports Complex & Ground": [
    15, 15, 15, 15, 16, 19, 25, 31, 34, 30, 28, 27, 29, 31, 34, 39, 48, 59, 67,
    63, 49, 34, 22, 16,
  ],
  "Wholesale & Traditional Markets": [
    22, 24, 29, 38, 52, 66, 78, 84, 88, 91, 94, 92, 85, 76, 68, 62, 58, 55, 51,
    46, 38, 30, 25, 22,
  ],
  "F&B & Commercial Hubs": [
    36, 28, 22, 19, 18, 21, 28, 36, 45, 53, 61, 68, 74, 77, 72, 69, 73, 79, 85,
    91, 93, 86, 68, 49,
  ],
  "North & Transit Corridor": [
    24, 23, 22, 23, 26, 34, 46, 58, 67, 72, 70, 66, 64, 63, 65, 67, 71, 75, 78,
    74, 62, 49, 36, 28,
  ],
  "Industrial & Tech Corridor": [
    18, 18, 18, 18, 19, 22, 27, 35, 44, 52, 59, 63, 66, 67, 65, 62, 58, 52, 44,
    36, 29, 24, 20, 19,
  ],
  "Residential & Mixed Wards": [
    20, 20, 21, 22, 25, 33, 45, 57, 62, 52, 42, 38, 36, 37, 39, 42, 46, 52, 58,
    61, 54, 41, 29, 22,
  ],
};

export function generate24HourZoneForecast(
  scope: AppScope,
  settings: SimulationSettings
): HourlyChartPoint[] {
  const isWeekend =
    settings.weekendSurge || WEEKEND_DAYS.includes(settings.dayOfWeek);
  const categories =
    scope === "bbmp" ? BBMP_ZONE_CATEGORIES : CAMPUS_ZONE_CATEGORIES;

  const scale = (zone: ZoneCategory, baseVal: number): number => {
    const dayMod = isWeekend ? ZONE_WEEKEND_MODIFIER[zone] : 1.0;
    const festMod = settings.campusFestMode ? ZONE_FEST_MODIFIER[zone] : 1.0;
    const adjusted =
      baseVal *
      (0.45 + 0.55 * settings.footfallFactor) *
      (0.55 + 0.45 * dayMod) *
      (0.6 + 0.4 * festMod);
    return Math.min(100, Math.max(5, Math.round(adjusted)));
  };

  return Array.from({ length: 24 }, (_, hour) => {
    const hourLabel = `${hour.toString().padStart(2, "0")}:00`;
    const point: HourlyChartPoint = { hour, hourLabel };
    categories.forEach((zone) => {
      point[zone] = scale(zone, BASE_HOURLY_CURVE[zone][hour]);
    });
    return point;
  });
}
